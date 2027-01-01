#!/usr/bin/env node
/** Crie uma cópia independente. Recuse destinos ocupados e temas desconhecidos. */
import { realpath, mkdir, readdir, cp, readFile, writeFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { registry, SKILL } from './lib/estatico.mjs';
import { insideOf } from './lib/conferir.mjs';
const [nome, destino, cor, ...sobra] = process.argv.slice(2);
const modelos = registry.modelos;
if (!nome || nome === '--listar') {
  for (const [id, m] of Object.entries(modelos)) console.log(id, '·', m.acao, '·', Object.keys(m.cores).filter(Boolean).join(', ') || 'padrão');
  process.exit(0);
}
function parar(msg) { console.error(msg); process.exit(64); }
if (!Object.hasOwn(modelos, nome) || !destino || sobra.length) parar('Uso: node scripts/criar.mjs modelo pasta-nova [tema]. Veja --listar.');
const m = modelos[nome];
const tema = cor === 'padrao' ? m.padrao : cor ?? m.padrao;
if (tema && !Object.hasOwn(m.cores, tema)) parar('Tema inválido. Consulte --listar.');
const alvo = resolve(destino);
let pai = dirname(alvo);
while (!(await realpath(pai).catch(() => null))) {
  if (pai === dirname(pai)) parar('Pasta inacessível.');
  pai = dirname(pai);
}
if (insideOf(SKILL, alvo) || insideOf(await realpath(SKILL), await realpath(pai))) parar('Escolha uma pasta fora da skill.');
await mkdir(dirname(alvo), { recursive: true });
try { await mkdir(alvo); } catch (e) {
  if (e.code === 'EEXIST') parar('Destino já existe. Use uma pasta nova.');
  throw e;
}
const origem = join(SKILL, 'assets', 'modelos', nome);
for (const item of await readdir(origem)) {
  await cp(join(origem, item), join(alvo, item), { recursive: true, force: false, errorOnExist: true });
}
{
  const file = join(alvo, 'index.html');
  const html = await readFile(file, 'utf8');
  const pattern = new RegExp('\\s' + m.atributo + '="[^"]*"','g');
  const clean = html.replace(/<script data-sixm-preview>[\s\S]*?<\/script>\s*/, '');
  const novo = !tema ? clean : clean.replace(/<html\b[^>]*>/i, tag => tag.replace(pattern,'').slice(0,-1) + ' ' + m.atributo + '="' + tema + '">');
  await writeFile(file, novo);
}
console.log('Protótipo local em', join(alvo, 'index.html'), '· Substitua os exemplos antes de publicar.');
