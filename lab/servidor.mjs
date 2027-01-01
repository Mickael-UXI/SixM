/** Disponibiliza apenas os seis recursos do laboratório. */
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';

const rotas = new Map([
  ['/', 'index.html'],
  ['/laboratorio.mjs', 'laboratorio.mjs'],
  ['/cinema.mjs', '../sixm-v4/assets/estudio/cinema.mjs'],
  ['/gsap.min.js', '../node_modules/gsap/dist/gsap.min.js'],
  ['/three.module.js', '../node_modules/three/build/three.module.js'],
  ['/three.core.js', '../node_modules/three/build/three.core.js'],
]);

export async function iniciar({ rede = false, porta = 0 } = {}) {
  const arquivos = new Map();
  for (const [rota, caminho] of rotas) {
    const url = new URL(caminho, import.meta.url);
    try { arquivos.set(rota, await readFile(url)); }
    catch { throw Error('Arquivo indisponível: '+fileURLToPath(url)+'. Confira a instalação em lab/README.md.'); }
  }
  const servidor = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const recurso = arquivos.get(req.url);
    if (!recurso || !['GET','HEAD'].includes(req.method)) { res.writeHead(404); res.end(); return; }
    res.setHeader('Content-Type', req.url === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8');
    res.end(req.method === 'GET' ? recurso : undefined);
  });
  await new Promise((ok, falha) => {
    servidor.once('error', falha);
    servidor.listen(porta, rede ? '0.0.0.0' : '127.0.0.1', ok);
  });
  const numero = servidor.address().port;
  return {
    numero,
    url: 'http://127.0.0.1:'+numero+'/',
    fechar() {
      return new Promise(ok => { servidor.close(ok); servidor.closeAllConnections(); });
    }
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rede = process.argv.includes('--rede');
  const app = await iniciar({ rede, porta: 4188 });
  console.log('Abra', app.url);
  if (rede) {
    console.log('Ativo em todas as interfaces IPv4. Use uma rede local de confiança. Encerre com Ctrl+C.');
    for (const ip of Object.values(networkInterfaces()).flat()) {
      if (ip.family === 'IPv4' && !ip.internal) console.log('http://'+ip.address+':'+app.numero+'/');
    }
  }
}
