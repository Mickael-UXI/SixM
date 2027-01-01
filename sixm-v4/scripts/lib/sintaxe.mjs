/** Analise a sintaxe sem executar o código do site. */
import { Script } from 'node:vm';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, posix } from 'node:path';

export async function verificarScripts({ pages, files, root }) {
  const problemas = [];
  const tipos = new Map();
  function validar(codigo, nome, modulo) {
    try {
      if (!modulo) {
        new Script(codigo, { filename: nome });
        return;
      }
      const r = spawnSync(process.execPath, ['--input-type=module', '--check'], {
        input: codigo, encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024
      });
      if (r.error) throw r.error;
      if (r.status !== 0) throw new Error(r.stderr.match(/SyntaxError:.+/)?.[0] || 'Módulo inválido');
    } catch (e) {
      problemas.push(nome + ' · ' + e.message);
    }
  }
  for (const [file, page] of pages) {
    for (const node of page.elements.filter(n => n.tag === 'script')) {
      const tipo = (node.attrs.type || '').toLowerCase().split(';')[0].trim();
      if (tipo && !/^(?:module|(?:text|application)\/(?:x-)?(?:java|ecma)script)$/.test(tipo)) continue;
      const modulo = tipo === 'module';
      if (!node.attrs.src) validar(node.raw, file + ':' + node.line, modulo);
      else {
        const src = node.attrs.src.split(/[?#]/)[0];
        if (/^(?:[a-z]+:|\/\/)/i.test(src)) continue;
        let local;
        try { local = decodeURIComponent(src); } catch { continue; }
        const path = posix.normalize(local.startsWith('/') ? local.slice(1) : posix.join(posix.dirname(file), local));
        if (!tipos.has(path)) tipos.set(path, new Set());
        tipos.get(path).add(modulo);
      }
    }
  }
  for (const file of files) {
    if (!/\.(?:[cm]?js)$/i.test(file) && !tipos.has(file)) continue;
    const source = await readFile(join(root, file), 'utf8');
    const esm = file.endsWith('.mjs') || (!file.endsWith('.cjs') && /^\s*(?:import\s*[^.(\s]|export\s|.*\bimport\.meta\b)/m.test(source));
    for (const modulo of tipos.get(file) ?? [esm]) validar(source, file, modulo);
  }
  return problemas;
}
