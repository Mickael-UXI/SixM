/** Endereço local que entrega só a pasta sob teste. `overlay` troca arquivos na memória, sem tocar no disco. */
import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

export async function serve(folder, { overlay = {} } = {}) {
  const root = await realpath(folder);
  const requests = [];
  const server = createServer(async (request, response) => {
    const answer = (status, body, type = 'text/plain; charset=utf-8') => {
      requests.push({ path: request.url, status, bytes: body?.length ?? 0 });
      response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') return answer(405, 'método não aceito');
    let path;
    try {
      path = decodeURIComponent(new URL(request.url, 'http://local').pathname);
    } catch {
      return answer(400, 'endereço inválido');
    }
    if (path.includes('\0')) return answer(400, 'endereço inválido');
    try {
      let relative = path.replace(/^\/+/, '');
      if (relative === '' || relative.endsWith('/')) relative += 'index.html';
      if (Object.hasOwn(overlay, relative)) return answer(200, overlay[relative], TYPES[extname(relative)]);
      // The real path resolves both ".." and links, so nothing outside the folder is served.
      const file = await realpath(join(root, relative));
      if (!file.startsWith(root + sep)) return answer(403, 'fora da pasta do site');
      if ((await stat(file)).isDirectory()) return answer(404, 'é uma pasta');
      return answer(200, await readFile(file), TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream');
    } catch {
      return answer(404, 'não encontrado');
    }
  });
  await new Promise((done, failed) => {
    server.once('error', failed);
    server.listen(0, '127.0.0.1', done);
  });
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    requests,
    close: () => new Promise((done) => { server.close(done); server.closeAllConnections(); }),
  };
}
