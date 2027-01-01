#!/usr/bin/env node
/**
 * Um comando para tudo: modelos (arquivos, navegador, roteiro e casos-limite), núcleo e paletas
 * iguais em toda parte, galerias, receitas, guias, DeepWork e os testes do próprio verificador.
 *
 *   node scripts/test-all.mjs [--out <pasta>] [--so <parte>[,<parte>]] [--matriz] [--static]
 *
 * Partes: arquivos, modelos, variacoes, resistencia, cores, galerias, receitas, deepwork, verificador, ou o nome de um modelo.
 * --registros <pasta> leva os ensaios D1 a D10 para o teste do DeepWork.
 */
import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { checkSite } from './lib/conferir.mjs';
import { checkGalleries, checkPackage, checkPalettes } from './lib/pacote.mjs';
import { checkRecipes } from './lib/receitas.mjs';
import { checkResistance } from './lib/resistencia.mjs';
import { registry, SKILL } from './lib/estatico.mjs';
import { launch } from './lib/navegador.mjs';
import { asText, createReport, EXIT, totals, writeJson } from './lib/relato.mjs';

const { values: options } = parseArgs({ options: { static: { type: 'boolean' }, out: { type: 'string' }, so: { type: 'string', default: '' }, registros: { type: 'string' }, matriz: { type: 'boolean' }, ajuda: { type: 'boolean' } } });
if (options.static && (options.so || options.matriz)) { console.error('--static não pode ser combinado com --so ou --matriz.'); process.exit(EXIT.usage); }
if (options.static) options.so = 'arquivos,regressao,deepwork';
const names = Object.keys(registry.modelos);
const PARTS = ['regressao', 'arquivos', 'modelos', 'variacoes', 'resistencia', 'cores', 'galerias', 'receitas', 'deepwork', 'verificador'];
const wanted = options.so.split(',').map((name) => name.trim()).filter(Boolean);
const unknown = wanted.filter((name) => !PARTS.includes(name) && !names.includes(name));
if (options.ajuda || unknown.length) {
  console.log(`${unknown.length ? `Parte desconhecida: ${unknown.join(', ')}\n` : ''}Uso: node scripts/test-all.mjs [--out <pasta>] [--so <partes>] [--matriz] [--static] [--registros <pasta>]\nPartes: ${[...PARTS, ...names].join(', ')}`);
  process.exit(unknown.length ? EXIT.usage : EXIT.ok);
}
const out = resolve(options.out ?? '../site-check');
if (out.startsWith(SKILL)) { console.error('--out precisa ficar fora da skill, para as capturas não entrarem no pacote.'); process.exit(EXIT.usage); }
const has = (part) => !wanted.length || wanted.includes(part);
const chosen = names.filter((name) => wanted.includes(name));
const run = promisify(execFile);
const started = Date.now();
const all = [];
const codes = [];
const finish = async (name, report) => {
  all.push(...report.results);
  codes.push(report.exitCode());
  console.log(`\n${name}\n${asText(report.results)}`);
  await writeJson(join(out, `${name}.json`), report.results);
};

/** Heavy work runs a few sites at a time, so a slow machine does not turn into false failures. */
const queue = [];
let shared = null;
const browser = async () => { shared ??= launch(); return shared; };
if (has('regressao')) queue.push(async () => {
  const { regressoes } = await import('./test-regressao.mjs');
  const report = createReport({ modelo:'sixm-v4', modo:'regressão' });
  await regressoes(report);
  await finish('regressao', report);
});
if (has('arquivos')) queue.push(async () => { const report = createReport({ modelo: 'pacote', modo: 'arquivos' }); await checkPackage(report); await finish('arquivos', report); });
for (const name of names) {
  const parts = [...(has('modelos') || chosen.includes(name) ? ['estatico', 'comum', 'roteiro'] : []), ...(has('variacoes') || chosen.includes(name) ? ['variacoes'] : [])];
  if (!parts.length || (chosen.length && !chosen.includes(name) && !wanted.some((part) => ['modelos', 'variacoes'].includes(part)))) continue;
  queue.push(async () => {
    const { browser: open, reason } = await browser();
    if (!open) {
      const { report } = await checkSite(join(SKILL, 'assets', 'modelos', name), { parts: ['estatico'] });
      report.blocked('conferência no navegador', reason);
      await finish(name, report);
      return;
    }
    const { report } = await checkSite(join(SKILL, 'assets', 'modelos', name), { browser: open, parts, matrix: options.matriz, out: join(out, name), parallel: 3 });
    await finish(name, report);
  });
}
for (const [part, check] of [['resistencia', checkResistance], ['cores', checkPalettes], ['galerias', checkGalleries], ['receitas', checkRecipes]]) {
  if (!has(part)) continue;
  queue.push(async () => {
    const report = createReport({ modelo: part, modo: 'pacote' });
    const { browser: open, reason } = await browser();
    if (open) await check(open, report, { out: join(out, part) });
    else report.blocked(`${part} no navegador`, reason);
    await finish(part, report);
  });
}
const LANES = Math.max(1, Math.min(3, Math.floor(availableParallelism() / 2)));
await Promise.all(Array.from({ length: LANES }, async () => { while (queue.length) await queue.shift()(); }));
await (await shared)?.browser?.close();

for (const [part, file] of [['deepwork', 'test-deepwork.mjs'], ['verificador', 'test-verificador.mjs']]) {
  if (!has(part) || !await stat(join(SKILL, 'scripts', file)).catch(() => null)) continue;
  const { code, stdout } = await run(process.execPath, [join(SKILL, 'scripts', file), '--out', out, ...(part === 'deepwork' && options.registros ? ['--registros', resolve(options.registros)] : [])], { maxBuffer: 1 << 26 }).then((result) => ({ code: 0, ...result }), (error) => ({ code: error.code ?? 1, stdout: `${error.stdout ?? ''}${error.stderr ?? ''}` }));
  codes.push(code);
  console.log(`\n${part}\n${stdout.trim()}`);
  try { all.push(...JSON.parse(await readFile(join(out, `${part}.json`), 'utf8')).resultados); } catch { codes.push(EXIT.product); console.log(`${part}: não gravou o resultado`); }
}

await writeJson(join(out, 'tudo.json'), all);
const sum = totals(all);
const code = codes.includes(EXIT.product) || codes.some((value) => ![EXIT.ok, EXIT.blocked].includes(value)) ? EXIT.product : codes.includes(EXIT.blocked) ? EXIT.blocked : EXIT.ok;
console.log(`\nTotal em ${Math.round((Date.now() - started) / 1000)} s: ${Object.entries(sum).filter(([, value]) => value).map(([name, value]) => `${value} ${name}(s)`).join(', ')}`);
console.log({ [EXIT.ok]: sum.pendente ? 'Nada reprovado. As pendências acima pedem olho humano.' : 'Tudo passou.', [EXIT.product]: 'Há falhas.', [EXIT.blocked]: 'Incompleto: faltou o navegador.' }[code]);
process.exit(code);
