#!/usr/bin/env node
/**
 * Junta as receitas de references/animacoes.md e references/3d.md numa página só, com cada exemplo
 * rodando, para o código documentado e a prévia nunca se afastarem.
 *
 *   node scripts/build-examples.mjs [saida.html]
 *   node scripts/build-examples.mjs --conferir   só compara; sai com 1 se a página estiver velha
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--conferir');
const out = resolve(process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? join(root, 'assets', 'exemplos.html'));
const GUIDES = [
  ['Animações', 'animacoes.md'],
  ['3D', '3d.md'],
];
// Every recipe shrinks with its frame: fixed sizes never push the page to the side.
const BASE = `*{box-sizing:border-box;min-width:0}html,body{height:100%}body{margin:0;display:grid;place-items:center;overflow-x:clip;background:#0b0614;color:#f3effa;font-family:system-ui,sans-serif}img,svg{max-width:100%}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition:none!important}}`;

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const block = (section, language) => section.match(new RegExp('^```' + language + '\\n([\\s\\S]*?)^```$', 'm'))?.[1] ?? '';

let body = '';
let count = 0;
const elsewhere = [];
for (const [title, file] of GUIDES) {
  const text = await readFile(join(root, 'references', file), 'utf8');
  let cards = '';
  for (const section of text.split(/^## /m).slice(1)) {
    const name = section.slice(0, section.indexOf('\n'));
    const html = block(section, 'html');
    if (html.includes('needs-network')) elsewhere.push(name);
    if (!html || html.includes('needs-network')) continue;
    count += 1;
    const page = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${name}</title><style>${BASE}\n${block(section, 'css')}</style>${html}<script>${block(section, 'js')}</script>`;
    cards += `<figure><iframe loading="lazy" title="${escape(name)}" srcdoc="${escape(page)}"></iframe><figcaption>${escape(name)}</figcaption></figure>\n`;
  }
  body += `<h2>${title}</h2>\n<div class="list">\n${cards}</div>\n`;
}

const page = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Exemplos de animação e 3D</title>
<meta name="description" content="${count} receitas de animação e 3D rodando, com o código em references.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Cpath d='M4 0l4 4-4 4-4-4z' fill='%237023f6'/%3E%3C/svg%3E">
<style>
*{box-sizing:border-box}
body{margin:0;padding:2rem 1rem;background:#07060a;color:#f4f2f8;font-family:system-ui,sans-serif;line-height:1.5}
main{max-width:72rem;margin:0 auto}
h2{margin:2.5rem 0 1rem}
a{color:#c9a8ff}
.list{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))}
figure{margin:0;min-width:0;border:1px solid #2a2440;border-radius:1rem;overflow:clip}
iframe{display:block;width:100%;height:18rem;border:0}
figcaption{padding:.75rem 1rem;font-weight:600}
</style>
</head>
<body>
<main>
<h1>Exemplos</h1>
<p>Cada quadro roda o código da receita de mesmo nome. São ${count}, todos sem internet.</p>
${body}<h2>Fora desta página</h2>
<p>Precisa de internet, por isso o código fica só no guia: ${elsewhere.join(', ')}.</p>
</main>
</body>
</html>
`;
const before = await readFile(out, 'utf8').catch(() => '');
if (checkOnly) {
  console.log(before === page ? `exemplos em dia: ${count}` : 'exemplos desatualizados: rode node scripts/build-examples.mjs');
  process.exit(before === page ? 0 : 1);
}
if (before !== page) await writeFile(out, page);
console.log(`${count} exemplos em ${out}`);
