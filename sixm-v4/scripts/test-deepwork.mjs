#!/usr/bin/env node
/**
 * Confere a integração do DeepWork na skill, em duas partes que não se misturam:
 *
 *  1. estrutura e lógica: a referência existe, é achada, conserva crédito e regras, as contas do texto
 *     fecham e nada dela vai para os sites. Cópias temporárias provam que cada falha é percebida.
 *  2. comportamento: com --registros, valida os registros dos ensaios D1 a D10 feitos com um agente.
 *     Sem registros, essa parte fica pendente: ler o texto não prova que ele é usado.
 *
 *   node scripts/test-deepwork.mjs [--registros <pasta com D1.json ... D10.json>] [--out <pasta>]
 */
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { listFiles, SKILL, workNotes } from './lib/estatico.mjs';
import { checkRecord } from './lib/registro.mjs';
import { asText, createReport, writeJson } from './lib/relato.mjs';

const { values: options } = parseArgs({ options: { registros: { type: 'string' }, out: { type: 'string' } } });
const FILE = 'references/deepwork.md';
const LINK = /\]\((?:\.\/)?references\/deepwork\.md\)/g;
const SECTIONS = 15;
const CASES = Array.from({ length: 10 }, (_, i) => `D${i + 1}`);

/* ---------- 1. structure ---------- */
/** Everything that has to hold for the module to be found and used. Works on any copy of the skill. */
async function integration(root) {
  const problems = [];
  const { files } = await listFiles(root);
  const text = await readFile(join(root, FILE), 'utf8').catch(() => null);
  if (text === null) problems.push(`${FILE} não existe`);
  else if (text.trim().length < 2000) problems.push(`${FILE} está vazio ou cortado`);
  const main = await readFile(join(root, 'SKILL.md'), 'utf8');
  const links = main.match(LINK)?.length ?? 0;
  if (links < 2) problems.push(`SKILL.md precisa do link para ${FILE} no fluxo e na tabela de recursos; achei ${links}`);
  if (!main.split('\n').some((line) => line.startsWith('|') && line.search(LINK) >= 0)) problems.push(`a tabela de recursos não leva a ${FILE}`);
  const copies = files.filter((file) => /deepwork.*\.md$/i.test(file) && file !== FILE);
  if (copies.length) problems.push(`há outra cópia do protocolo: ${copies.join(', ')}`);
  if (files.filter((file) => /(?:^|\/)SKILL\.md$/.test(file)).length !== 1) problems.push('há mais de um SKILL.md');
  if (text) {
    if (/^---\n/.test(text)) problems.push(`${FILE} tem cabeçalho de skill e poderia disparar sozinho`);
    if (!text.includes('@lksaura') || !text.includes('DeepWork 2.5')) problems.push('falta o crédito a @lksaura e ao DeepWork 2.5');
    if (!/terminava no meio da seção 15/.test(text)) problems.push('falta o aviso sobre a seção 15 recebida pela metade');
    const numbers = [...text.matchAll(/^## (\d+)\. /gm)].map(([, number]) => Number(number));
    if (numbers.join() !== Array.from({ length: SECTIONS }, (_, i) => i + 1).join()) problems.push(`as seções precisam ir de 1 a ${SECTIONS}; achei ${numbers.join(', ')}`);
    const ending = text.split(/^## 15\. /m)[1] ?? '';
    for (const rule of [/quando a decisão estiver sustentada/, /Mude o método/, /marque a parte afetada como pendente/, /Retome quando houver dado novo/]) if (!rule.test(ending)) problems.push(`a regra de encerramento perdeu: ${rule.source}`);
  }
  const sites = files.filter((file) => file.startsWith('assets/modelos/') && file.split('/').length > 3);
  for (const note of await workNotes(root, sites)) problems.push(`registro de trabalho dentro de um site: ${note}`);
  return problems;
}

/* ---------- the sums written in the text, done again ---------- */
function sums(text) {
  const problems = [];
  const number = (value) => Number(value.replace(',', '.'));
  const growth = text.match(/aumento de ([\d,]+)% para ([\d,]+)% corresponde a ([\d,]+) ponto percentual e a ([\d,]+)% de crescimento/);
  if (!growth) problems.push('o exemplo de ponto percentual não está no texto');
  else {
    const [from, to, points, relative] = growth.slice(1).map(number);
    if (Math.abs(to - from - points) > 1e-9 || Math.abs(((to - from) / from) * 100 - relative) > 1e-9) problems.push(`${from}% para ${to}% não são ${points} ponto e ${relative}%`);
  }
  const visit = text.match(/(\d+)h \+ (\d+) min = (\d+)h(\d*)/);
  const closing = text.match(/a loja fecha às (\d+)h/);
  const shorter = text.match(/Com (\d+) min termina às (\d+)h/);
  if (!visit || !closing || !shorter) problems.push('o exemplo de agenda não está no texto');
  else {
    const start = Number(visit[1]) * 60;
    const end = Number(visit[3]) * 60 + Number(visit[4] || 0);
    const close = Number(closing[1]) * 60;
    if (start + Number(visit[2]) !== end) problems.push(`a soma do exemplo não fecha: ${visit[0]}`);
    if (end <= close) problems.push('o exemplo recusado caberia no horário');
    if (start + Number(shorter[1]) !== Number(shorter[2]) * 60 || start + Number(shorter[1]) > close) problems.push(`o exemplo aceito não fecha: ${shorter[0]}`);
  }
  return problems;
}

/* ---------- broken on purpose ---------- */
const BREAKS = [
  { nome: 'referência removida', fazer: (root) => rm(join(root, FILE)), espera: /deepwork\.md não existe/ },
  { nome: 'referência vazia', fazer: (root) => writeFile(join(root, FILE), ''), espera: /vazio ou cortado/ },
  { nome: 'caminho quebrado no SKILL.md', fazer: async (root) => { const file = join(root, 'SKILL.md'); await writeFile(file, (await readFile(file, 'utf8')).replaceAll('references/deepwork.md', 'references/deep-work.md')); }, espera: /precisa do link.*achei 0/ },
  { nome: 'link só no fluxo', fazer: async (root) => { const file = join(root, 'SKILL.md'); await writeFile(file, (await readFile(file, 'utf8')).split('\n').filter((line) => !(line.startsWith('|') && line.includes('deepwork.md'))).join('\n')); }, espera: /tabela de recursos não leva/ },
  { nome: 'crédito apagado', fazer: async (root) => { const file = join(root, FILE); await writeFile(file, (await readFile(file, 'utf8')).replaceAll('@lksaura', 'autoria')); }, espera: /falta o crédito/ },
  { nome: 'encerramento cortado', fazer: async (root) => { const file = join(root, FILE); await writeFile(file, (await readFile(file, 'utf8')).split('## 15.')[0]); }, espera: /encerramento perdeu/ },
  { nome: 'cabeçalho de skill na referência', fazer: async (root) => { const file = join(root, FILE); await writeFile(file, `---\nname: deepwork\n---\n${await readFile(file, 'utf8')}`); }, espera: /disparar sozinho/ },
  { nome: 'protocolo copiado para um site', fazer: (root) => cp(join(root, FILE), join(root, 'assets', 'modelos', 'botica', 'notas.md')), espera: /dentro de um site: .*botica\/notas\.md/ },
  { nome: 'registro privado dentro de um site', fazer: (root) => writeFile(join(root, 'assets', 'modelos', 'botica', 'dados.json'), '{"estado_teste":"passou"}'), espera: /dentro de um site: .*dados\.json/ },
];

/* ---------- the record itself ---------- */
const NEW = { caso: 'exemplo', modo: 'profundo', acesso: 'local', entrada: 'dois itens de nomes iguais', esperado_centavos: 3100, observado_centavos: null, estado_teste: 'nao_executado', evidencias: [], limite: 'cálculo e interface avaliados separadamente' };
const DONE = { ...NEW, observado_centavos: 3100, estado_teste: 'passou', ensaio: 'execucao', avaliador: 'autoavaliacao', evidencias: ['saida.txt#total 31,00'] };
const RECORDS = [
  { nome: 'registro novo', dados: NEW, espera: null },
  { nome: 'aprovado com evidência', dados: DONE, espera: null },
  { nome: 'falha com valor observado', dados: { ...DONE, estado_teste: 'falhou', observado_centavos: 3000 }, espera: null },
  { nome: 'aprovado sem evidência', dados: { ...DONE, evidencias: [] }, espera: /aprovado sem evidência/ },
  { nome: 'aprovado sem valor observado', dados: { ...DONE, observado_centavos: null }, espera: /aprovado sem observado_centavos/ },
  { nome: 'aprovado com valor errado', dados: { ...DONE, observado_centavos: 3099 }, espera: /diferente do esperado/ },
  { nome: 'evidência que não existe', dados: { ...DONE, evidencias: ['captura.png'] }, espera: /não encontrada/ },
  { nome: 'evidência sem o trecho', dados: { ...DONE, evidencias: ['saida.txt#total 32,00'] }, espera: /não está em/ },
  { nome: 'evidência fora da pasta', dados: { ...DONE, evidencias: ['../saida.txt'] }, espera: /fora da pasta/ },
  { nome: 'aprovado só por leitura', dados: { ...DONE, ensaio: 'leitura' }, espera: /não aprovam comportamento/ },
  { nome: 'resultado antes de rodar', dados: { ...NEW, observado_centavos: 3100 }, espera: /não rodou/ },
  { nome: 'estado inventado', dados: { ...DONE, estado_teste: 'aprovado com louvor' }, espera: /estado_teste precisa ser/ },
];

const report = createReport({ modelo: 'deepwork', modo: 'integração' });
report.list('estrutura: referência ligada e completa', await integration(SKILL));
report.list('lógica: as contas do texto fecham', sums(await readFile(join(SKILL, FILE), 'utf8').catch(() => '')));

const work = await mkdtemp(join(tmpdir(), 'sixm-deepwork-'));
try {
  const KEEP = ['SKILL.md', 'references', join('assets', 'modelos', 'botica')];
  await Promise.all(BREAKS.map(async ({ nome, fazer, espera }, i) => {
    const root = join(work, String(i));
    await mkdir(join(root, 'assets', 'modelos'), { recursive: true });
    for (const path of KEEP) await cp(join(SKILL, path), join(root, path), { recursive: true });
    const before = await integration(root);
    await fazer(root);
    const after = await integration(root);
    if (before.length) report.fail(`percebe: ${nome}`, `a cópia intacta já reprova: ${before[0]}`);
    else if (after.some((problem) => espera.test(problem))) report.pass(`percebe: ${nome}`);
    else report.fail(`percebe: ${nome}`, after.length ? `reprovou por outro motivo: ${after[0]}` : 'não percebeu');
  }));
  const proof = join(work, 'registros');
  await mkdir(proof);
  await writeFile(join(proof, 'saida.txt'), 'item 12,00\nitem 19,00\ntotal 31,00\n');
  for (const { nome, dados, espera } of RECORDS) {
    const problems = await checkRecord(dados, proof);
    if (!espera) report.list(`registro: aceita ${nome}`, problems);
    else if (problems.some((problem) => espera.test(problem))) report.pass(`registro: recusa ${nome}`);
    else report.fail(`registro: recusa ${nome}`, problems[0] ?? 'foi aceito');
  }
} finally {
  await rm(work, { recursive: true, force: true });
}

/* ---------- 2. behavior, from records ---------- */
let grade = null;
if (!options.registros) {
  report.manual('comportamento D1 a D10', 'sem --registros: a estrutura foi conferida, o uso num pedido real não');
} else {
  const folder = resolve(options.registros);
  grade = 0;
  for (const name of CASES) {
    const label = `comportamento ${name}`;
    const record = await readFile(join(folder, `${name}.json`), 'utf8').then(JSON.parse).catch(() => null);
    if (!record) { report.manual(label, 'sem registro legível: vale zero por enquanto'); continue; }
    const problems = await checkRecord(record, folder);
    if (record.caso !== name) problems.push(`o registro diz ${record.caso}`);
    if (problems.length) report.list(label, problems);
    else if (record.estado_teste === 'passou') { grade += 1; report.pass(label, { observado: `${record.avaliador}, ${record.modo}, ${record.acesso}` }); }
    else if (record.estado_teste === 'falhou') report.fail(label, record.limite);
    else report.manual(label, `${record.estado_teste}: ${record.limite}`);
  }
}
console.log(asText(report.results));
console.log(grade === null ? 'Nota de comportamento: ainda não medida.' : `Nota de comportamento: ${grade} de ${CASES.length}.`);
if (options.out) await writeJson(join(resolve(options.out), 'deepwork.json'), report.results, { nota: grade });
process.exit(report.exitCode());
