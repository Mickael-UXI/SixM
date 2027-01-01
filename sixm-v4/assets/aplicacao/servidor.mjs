import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';

const derivar = promisify(scrypt);
const validade = 8 * 60 * 60;
const cookie = 'cais_sid';
const localhost = '127.0.0.1';
const limite = 16384;
const somar = texto => createHash('sha256').update(texto).digest('hex');
const novaChave = () => randomBytes(32).toString('hex');
const campos = 'id, cliente, projeto, resumo, etapa, revisao, atualizado';
const estaticos = new Map([
  ['/', 'index.html', 'text/html'],
  ['/app.mjs', 'app.mjs', 'text/javascript'],
  ['/cais.css', 'cais.css', 'text/css']
].map(([rota, nome, tipo]) => [rota, [tipo, readFileSync(new URL('./public/' + nome, import.meta.url))]]));

class Falha extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}
function exigir(ok, status = 400, mensagem = 'Confira os dados enviados.') {
  if (!ok) throw new Falha(status, mensagem);
}
function responder(res, status, valor) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(valor));
}
async function corpo(req, permitidos) {
  exigir(req.headers['content-type']?.split(';')[0].trim().toLowerCase() === 'application/json', 415, 'Use JSON.');
  const excedido = 'Envie no máximo 16 KiB.';
  exigir(Number(req.headers['content-length'] || 0) <= limite, 413, excedido);
  const partes = [];
  let tamanho = 0;
  for await (const parte of req) {
    tamanho += parte.length;
    exigir(tamanho <= limite, 413, excedido);
    partes.push(parte);
  }
  let dados;
  try { dados = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes))); }
  catch { throw new Falha(400, 'JSON inválido.'); }
  exigir(dados && typeof dados === 'object' && !Array.isArray(dados) &&
    Object.keys(dados).length === permitidos.length && permitidos.every(nome => Object.hasOwn(dados, nome)));
  return dados;
}
function texto(valor, max) {
  exigir(typeof valor === 'string' && valor.isWellFormed() && valor.trim() && valor.trim().length <= max &&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(valor), 422, 'Revise os campos e seus limites.');
  return valor.trim();
}
function definirCookie(res, token = '') {
  res.setHeader('Set-Cookie', cookie + '=' + token + '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=' + (token ? validade : 0));
}
function abrirBanco(caminho) {
  if (caminho !== ':memory:') mkdirSync(dirname(caminho), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(caminho);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=2000;
    CREATE TABLE IF NOT EXISTS contas (
      id INTEGER PRIMARY KEY, usuario TEXT UNIQUE NOT NULL, sal TEXT NOT NULL, senha_hash BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessoes (
      chave TEXT PRIMARY KEY, dono INTEGER NOT NULL REFERENCES contas(id), expira INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS por_expiracao ON sessoes(expira);
    CREATE TABLE IF NOT EXISTS briefings (
      id TEXT PRIMARY KEY, dono INTEGER NOT NULL REFERENCES contas(id),
      cliente TEXT NOT NULL, projeto TEXT NOT NULL, resumo TEXT NOT NULL,
      etapa TEXT NOT NULL DEFAULT 'entrada' CHECK(etapa IN ('entrada','producao','entregue')),
      revisao INTEGER NOT NULL DEFAULT 1, atualizado TEXT NOT NULL, pedido TEXT NOT NULL,
      UNIQUE(dono, pedido)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS recentes ON briefings(dono, atualizado DESC);
  `);
  return db;
}

export async function iniciar({
  caminho = join(homedir(), '.sixm-cais', 'cais.sqlite'), porta = 4177,
  origemProxy, agora = Date.now
} = {}) {
  exigir(Number.isInteger(porta) && porta >= 0 && porta <= 65535, 400, 'Porta inválida.');
  if (origemProxy) {
    const url = new URL(origemProxy);
    exigir(url.origin === origemProxy && url.protocol === 'http:' && url.hostname === localhost && url.port,
      400, 'A origem do proxy deve ser http://127.0.0.1 com porta explícita.');
  }
  const db = abrirBanco(caminho);
  const tentativas = [];
  let ativos = 0;
  async function autenticar(req, res, cadastro, anterior) {
    const { usuario: bruto, senha } = await corpo(req, ['usuario', 'senha']);
    const usuario = texto(bruto, 32).toLowerCase();
    exigir(/^[a-z0-9._-]{3,32}$/.test(usuario), 422, 'Use de 3 a 32 letras sem acento, números, pontos, traços ou sublinhados.');
    exigir(typeof senha === 'string' && senha.isWellFormed() && senha.trim().length >= 12 && senha.length <= 128,
      422, 'Use uma senha de 12 a 128 caracteres.');
    while (tentativas.length && tentativas[0] <= agora() - 60000) tentativas.shift();
    exigir(tentativas.length < 12 && ativos < 2, 429, 'Aguarde um minuto antes de tentar novamente.');
    tentativas.push(agora());
    const conta = db.prepare('SELECT * FROM contas WHERE usuario=?').get(usuario);
    const sal = !cadastro && conta ? conta.sal : novaChave();
    ativos++;
    let hash;
    try {
      hash = await derivar(senha, sal, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 });
    } finally { ativos--; }
    const token = novaChave();
    db.exec('BEGIN IMMEDIATE');
    try {
      let dono;
      if (cadastro) {
        const nova = db.prepare('INSERT INTO contas(usuario, sal, senha_hash) VALUES (?,?,?) ON CONFLICT(usuario) DO NOTHING')
          .run(usuario, sal, hash);
        exigir(nova.changes, 409, 'Nome de usuário indisponível.');
        dono = nova.lastInsertRowid;
      } else {
        exigir(conta && timingSafeEqual(hash, conta.senha_hash), 401, 'Usuário ou senha incorretos.');
        dono = conta.id;
      }
      db.prepare('DELETE FROM sessoes WHERE chave=? OR expira<=?').run(anterior, agora());
      db.prepare('INSERT INTO sessoes VALUES(?,?,?)').run(somar(token), dono, agora() + validade * 1000);
      db.exec('COMMIT');
    } catch (erro) { db.exec('ROLLBACK'); throw erro; }
    definirCookie(res, token);
    responder(res, cadastro ? 201 : 200, { usuario });
  }

  async function atender(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const host = localhost + ':' + servidor.address().port;
    const origem = req.headers.origin;
    exigir(req.headers.host === host || (origemProxy && 'http://' + req.headers.host === origemProxy), 403, 'Host inválido.');
    exigir(!req.headers['sec-fetch-site'] || ['same-origin','none'].includes(req.headers['sec-fetch-site']), 403, 'Acesso externo bloqueado.');
    if (req.method !== 'GET' || origem) {
      exigir(origem && (origem === 'http://' + host || origem === origemProxy), 403, 'Origem inválida.');
    }
    const rota = req.url;
    const metodo = req.method;
    if (metodo === 'GET' && estaticos.has(rota)) {
      const [tipo, conteudo] = estaticos.get(rota);
      res.writeHead(200, { 'Content-Type': tipo + '; charset=utf-8' });
      return res.end(conteudo);
    }
    const token = req.headers.cookie?.match(/(?:^|;\s*)cais_sid=([a-f0-9]{64})(?:;|$)/)?.[1];
    const chave = token ? somar(token) : '';
    if (metodo === 'POST' && ['/api/cadastro', '/api/login'].includes(rota)) {
      return autenticar(req, res, rota === '/api/cadastro', chave);
    }
    const usuarioDaAba = req.headers['x-cais-usuario'];
    const sessaoAtual = () => {
      const sessao = db.prepare('SELECT dono, usuario FROM sessoes JOIN contas ON contas.id=dono WHERE chave=? AND expira>?')
        .get(chave, agora());
      if (sessao && usuarioDaAba !== undefined) {
        exigir(usuarioDaAba === sessao.usuario, 401, 'A conta mudou em outra aba. Atualize a página.');
      }
      return sessao;
    };
    if (metodo === 'POST' && rota === '/api/logout') {
      // As abas compartilham o cookie. Só a aba que exibe a conta atual pode encerrá-la.
      if (sessaoAtual()) {
        exigir(usuarioDaAba, 400, 'Informe o usuário da aba em X-Cais-Usuario.');
        db.prepare('DELETE FROM sessoes WHERE chave=?').run(chave);
        definirCookie(res);
      }
      return responder(res, 200, { saiu: true });
    }
    const id = rota.match(/^\/api\/briefings\/([a-f0-9-]{36})$/)?.[1];
    const lista = rota === '/api/briefings';
    exigir(lista || id || rota === '/api/sessao', 404, 'Recurso indisponível.');
    const conta = () => {
      const sessao = sessaoAtual();
      exigir(sessao, 401, 'Entre para continuar.');
      return sessao;
    };
    const { dono, usuario } = conta();
    if (metodo === 'GET' && rota === '/api/sessao') return responder(res, 200, { usuario });
    if (metodo === 'GET' && lista) {
      const itens = db.prepare(`SELECT ${campos} FROM briefings WHERE dono=? ORDER BY atualizado DESC, rowid DESC`).all(dono);
      return responder(res, 200, { itens });
    }
    if (metodo === 'POST' && lista) {
      const chavePedido = req.headers['idempotency-key'];
      exigir(typeof chavePedido === 'string' && /^[a-zA-Z0-9_-]{16,96}$/.test(chavePedido), 400, 'Inclua uma chave de idempotência.');
      const dados = await corpo(req, ['cliente', 'projeto', 'resumo']);
      const cliente = texto(dados.cliente, 80);
      const projeto = texto(dados.projeto, 100);
      const resumo = texto(dados.resumo, 2000);
      conta(); // O usuário pode sair enquanto o servidor lê o corpo.
      const { changes } = db.prepare(`INSERT INTO briefings (id, dono, cliente, projeto, resumo, atualizado, pedido)
        VALUES(?,?,?,?,?,?,?) ON CONFLICT(dono, pedido) DO NOTHING`)
        .run(randomUUID(), dono, cliente, projeto, resumo, new Date(agora()).toISOString(), chavePedido);
      const item = db.prepare(`SELECT ${campos} FROM briefings WHERE dono=? AND pedido=?`).get(dono, chavePedido);
      exigir(item.cliente === cliente && item.projeto === projeto && item.resumo === resumo,
        409, 'Essa chave já foi usada em outro pedido.');
      return responder(res, changes ? 201 : 200, item);
    }
    if (id && ['GET', 'PATCH'].includes(metodo)) {
      const registro = () => {
        const item = db.prepare(`SELECT ${campos} FROM briefings WHERE dono=? AND id=?`).get(dono, id);
        exigir(item, 404, 'Recurso indisponível.');
        return item;
      };
      if (metodo === 'GET') return responder(res, 200, registro());
      const { etapa, revisao } = await corpo(req, ['etapa', 'revisao']);
      exigir(['entrada', 'producao', 'entregue'].includes(etapa) && Number.isSafeInteger(revisao) && revisao > 0, 422, 'Etapa ou revisão inválida.');
      conta();
      const { changes } = db.prepare(`UPDATE briefings SET etapa=?, revisao=revisao+1, atualizado=?
        WHERE dono=? AND id=? AND revisao=?`).run(etapa, new Date(agora()).toISOString(), dono, id, revisao);
      const item = registro();
      exigir(changes, 409, 'O briefing foi alterado em outra aba. Atualize a lista.');
      return responder(res, 200, item);
    }
    res.setHeader('Allow', lista ? 'GET, POST' : id ? 'GET, PATCH' : 'GET');
    throw new Falha(405, 'Método indisponível.');
  }
  const servidor = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, (req, res) => {
    atender(req, res).catch(erro => {
      if (res.headersSent || res.destroyed) return;
      if (erro instanceof Falha) return responder(res, erro.status, { erro: erro.message });
      console.error('Falha interna do Cais', erro.code || erro.name);
      responder(res, 500, { erro: 'Falha ao concluir o pedido. Tente novamente.' });
    });
  });
  servidor.once('close', () => db.close());
  await new Promise((ok, falhou) => {
    servidor.once('error', falhou);
    servidor.listen(porta, localhost, () => { servidor.off('error', falhou); ok(); });
  }).catch(erro => { db.close(); throw erro; });
  return servidor;
}

if (import.meta.main) {
  process.umask(0o077);
  const servidor = await iniciar({
    porta: Number(process.env.CAIS_PORTA || 4177),
    caminho: process.env.CAIS_BANCO ? resolve(process.env.CAIS_BANCO) : undefined,
    origemProxy: process.env.CAIS_ORIGEM_PROXY
  });
  console.log('Cais em http://' + localhost + ':' + servidor.address().port);
  for (const sinal of ['SIGINT', 'SIGTERM']) process.once(sinal, () => servidor.close());
}
