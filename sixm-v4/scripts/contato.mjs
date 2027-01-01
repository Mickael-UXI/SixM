#!/usr/bin/env node
/**
 * Troca o WhatsApp do site em todos os lugares de uma vez, mantendo as mensagens escritas.
 *
 *   node scripts/contato.mjs <pasta do site> <número com país, só dígitos>
 *   node scripts/contato.mjs <pasta do site> nenhum     ainda sem número: os botões copiam o texto
 *
 * Muda data-whatsapp no <html> e os links marcados com data-acao="whatsapp" ou que já apontam para o WhatsApp.
 */
import { realpath, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { decodeEntities } from './lib/html.mjs';
import { listFiles, readWhatsapp, SKILL } from './lib/estatico.mjs';

const stop = (message) => { console.error(message); process.exit(64); };
const [folder, given] = process.argv.slice(2);
if (!folder || !given || ['--ajuda', '-h', '--help'].includes(folder)) stop('Uso: node scripts/contato.mjs <pasta do site> <número com país | nenhum>');
const number = given === 'nenhum' ? '' : given.replace(/[\s().+-]/g, '');
if (given !== 'nenhum' && !/^[1-9]\d{7,14}$/.test(number)) stop('Número inválido. Use o país, o DDD e o número, por exemplo: 55 11 e o restante. São de 8 a 15 dígitos.');

const attribute = (tag, name) => { const found = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i')); return found ? decodeEntities(found[1] ?? found[2]) : null; };
const quote = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const without = (tag, name) => tag.replace(new RegExp(`\\s${name}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'i'), '');
const put = (tag, name, value) => without(tag, name).replace(/\s*\/?>$/, () => ` ${name}="${quote(value)}">`);

if (!relative(await realpath(SKILL), await realpath(folder).catch(() => resolve(folder))).match(/^\.\.(?:[\\/]|$)/)) stop('Esta pasta é da skill. Copie o modelo para a pasta do seu projeto e rode o comando na cópia.');
const { root, files } = await listFiles(resolve(folder)).catch(() => stop(`Pasta não encontrada: ${folder}`));
let links = 0;
let pages = 0;
for (const file of files.filter((name) => /\.html?$/i.test(name))) {
  const path = join(root, file);
  const before = await readFile(path, 'utf8');
  let after = before.replace(/<a\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi, (tag) => {
    const link = readWhatsapp(attribute(tag, 'href') ?? '');
    if (!link && attribute(tag, 'data-acao') !== 'whatsapp') return tag;
    links += 1;
    const message = attribute(tag, 'data-mensagem') ?? link?.message ?? '';
    // Without a number the message waits in data-mensagem and no link points nowhere.
    if (!number) return put(put(without(tag, 'href'), 'data-acao', 'whatsapp'), 'data-mensagem', message);
    return put(without(tag, 'data-mensagem'), 'href', `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`);
  });
  after = after.replace(/<html\b[^>]*>/i, (tag) => (attribute(tag, 'data-whatsapp') === null ? tag : tag.replace(/(\sdata-whatsapp\s*=\s*)(?:"[^"]*"|'[^']*')/i, `$1"${number}"`)));
  if (after === before) continue;
  await writeFile(path, after);
  pages += 1;
}
if (!links && !pages) { console.log('Nenhum link de WhatsApp nesta pasta: nada mudou.'); process.exit(0); }
console.log(`${pages} página(s) alterada(s), ${links} link(s) ${number ? `com o número terminado em ${number.slice(-2)}` : 'sem número: os botões copiam o texto até haver um'}.`);
