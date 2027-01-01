#!/usr/bin/env node
/**
 * Confere um site estático como um visitante: arquivos, links, leitura, toque, teclado, telas
 * pequenas, sem movimento, sem JavaScript e, com data-modelo, a ação principal do começo ao fim.
 */
import { carregar } from './lib/cenario.mjs';
import { stat, realpath } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkSite, insideOf } from './lib/conferir.mjs';
import { SKILL } from './lib/estatico.mjs';
import { asText, EXIT, totals, writeJson } from './lib/relato.mjs';

const HELP = `Confere um site estático.

  node scripts/check.mjs <pasta do site> [opções]

  --out <pasta>        onde gravar capturas e resultado.json (padrão: site-check, fora do site)
  --final              também recusa restos do exemplo: marca, telefone e textos fictícios
  --static             atalho para --so estatico
  --so <parte>         "estatico" (só arquivos, sem navegador) ou "navegador"
  --matriz             acrescenta 360, 390, 768, 1024, 1280, 1440, 1920 e 3840 px e letra em 200%
  --navegador <nome>   chromium (padrão), firefox ou webkit, se estiverem instalados
  --cenario <json>     testa os passos personalizados adicionais no navegador
  --tudo               lista também o que passou e o que foi dispensado
  --ajuda              mostra este texto

Saída: 0 sem falhas; 1 falha no site; 2 faltou o navegador (a parte dos arquivos roda mesmo assim);
3 revisão pendente em --final; 64 comando errado. Itens PENDENTE precisam de olho humano: não são falha nem aprovação.
Playwright serve só para conferir. O site não depende dele nem do Node.`;

const stop = (message) => { console.error(`${message}\nAjuda: node scripts/check.mjs --ajuda`); process.exit(EXIT.usage); };

let options;
let positionals;
try {
  ({ values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      static: { type: 'boolean' }, cenario: { type: 'string' }, out: { type: 'string' }, final: { type: 'boolean' }, so: { type: 'string' }, matriz: { type: 'boolean' },
      navegador: { type: 'string', default: 'chromium' }, tudo: { type: 'boolean' }, ajuda: { type: 'boolean', short: 'h' }, help: { type: 'boolean' },
    },
  }));
} catch (error) {
  stop(`Opção não reconhecida: ${error.message.split('.')[0]}`);
}
if (options.ajuda || options.help) { console.log(HELP); process.exit(EXIT.ok); }
if (positionals.length > 1) stop('Informe uma pasta só. Caminho com espaços vai entre aspas.');
if (options.static && options.so==='navegador') stop('Escolha um modo de conferência.');
if (options.static) options.so='estatico';
if (options.so && !['estatico', 'navegador'].includes(options.so)) stop('--so aceita "estatico" ou "navegador".');
if (!['chromium', 'firefox', 'webkit'].includes(options.navegador)) stop('--navegador aceita chromium, firefox ou webkit.');

let folder = resolve(positionals[0] ?? '.');
const kind = await stat(folder).catch(() => null);
if (!kind) stop(`Pasta não encontrada: ${folder}`);
folder = await realpath(folder);
if (!kind.isDirectory()) stop(`Isto não é uma pasta: ${folder}. Informe a pasta que tem o index.html.`);
if (insideOf(SKILL, folder) && !insideOf(join(SKILL, 'assets'), folder)) stop(`O site está dentro da pasta da skill (${SKILL}) e se perde quando ela for atualizada. Mova-o para a pasta do projeto e confira de novo.`);
let out = resolve(options.out ?? 'site-check');
if (insideOf(folder, out)) {
  if (options.out) stop('--out precisa ficar fora da pasta do site, para as capturas não irem ao ar junto.');
  out = join(dirname(folder), 'site-check');
}
if (insideOf(SKILL, out)) stop('As capturas não ficam na pasta da skill. Informe --out com uma pasta do projeto.');

const parts = { estatico: ['estatico'], navegador: ['comum', 'roteiro'] }[options.so] ?? ['estatico', 'comum', 'roteiro'];
if (options.cenario && options.so==='estatico') stop('--cenario precisa de navegador');
const scenario = options.cenario ? await carregar(options.cenario).catch(e=>stop(e.message)) : null;
const { report } = await checkSite(folder, { scenario, final: options.final, out, engine: options.navegador, matrix: options.matriz, parts });
await writeJson(join(out, 'resultado.json'), report.results, { pasta: relative(process.cwd(), folder) || '.', final: Boolean(options.final), navegador: options.navegador });

console.log(asText(report.results, { verbose: options.tudo }));
const { pendente } = totals(report.results);
const code = report.exitCode() || (pendente && options.final ? 3 : 0);
if (pendente) console.log(`Olhe ${pendente} item(ns) pendente(s) antes de entregar.`);
console.log(`Capturas e resultado.json: ${out}`);
console.log({ 3: 'Revisão manual pendente.', [EXIT.ok]: 'Sem falhas nos testes automáticos.', [EXIT.product]: 'Há falhas para corrigir.', [EXIT.blocked]: 'Conferência incompleta: a parte visual não rodou.' }[code]);
process.exit(code);
