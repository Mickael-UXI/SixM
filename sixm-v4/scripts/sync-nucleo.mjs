#!/usr/bin/env node
/**
 * Copia os arquivos de assets/nucleo para dentro de cada modelo, entre os marcadores
 * "<arquivo>:inicio" e "<arquivo>:fim". Assim cada pasta continua abrindo sozinha com dois cliques.
 *
 *   node scripts/sync-nucleo.mjs            grava as cópias
 *   node scripts/sync-nucleo.mjs --conferir só compara; sai com 1 se alguma estiver diferente
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const models = join(root, 'assets', 'modelos');
const checkOnly = process.argv.includes('--conferir');
const PARTS = ['nucleo.js', 'nucleo.css', 'cabeca.js'];

const source = {};
for (const part of PARTS) source[part] = (await readFile(join(root, 'assets', 'nucleo', part), 'utf8')).trimEnd();

const preview = (await readFile(join(root,'assets/nucleo/previa.js'),'utf8')).trimEnd();
let stale = 0;
for (const entry of await readdir(models, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const file = join(models, entry.name, 'index.html');
  const before = await readFile(file, 'utf8');
  let after = before;
  for (const part of PARTS) {
    const name = part.replace('.', '\\.');
    const region = new RegExp(`(/\\* ${name}:inicio[^\\n]*\\*/\\n)[\\s\\S]*?(/\\* ${name}:fim \\*/)`);
    if (!region.test(after)) {
      if (!before.includes('SixM.start(')) continue;
      console.error(`${entry.name}: faltam os marcadores ${part}:inicio e ${part}:fim`);
      process.exit(1);
    }
    after = after.replace(region, (_, open, close) => `${open}${source[part]}\n${close}`);
  }
  const widget = '<script data-sixm-preview>\n'+preview+'\n</script>';
  const marker = /<script data-sixm-preview>[\s\S]*?<\/script>/;
  after = marker.test(after) ? after.replace(marker,()=>widget) : after.replace('</body>',()=>widget+'\n</body>');
  if (after === before) continue;
  stale += 1;
  console.log(`${checkOnly ? 'desatualizado' : 'atualizado'}: ${entry.name}`);
  if (!checkOnly) await writeFile(file, after);
}
if (!stale) console.log('núcleo igual em todos os modelos');
if (checkOnly && stale) process.exit(1);
