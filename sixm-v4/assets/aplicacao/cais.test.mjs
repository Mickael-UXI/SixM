import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { iniciar } from './servidor.mjs';
import { atualizarAposSalvar, criarCais, ErroCais } from './react/cais.ts';
import { consultarClientes } from './integracao.mjs';

const pedido = { cliente: 'Oficina', projeto: 'Catálogo', resumo: 'Revisar <fotos> e medidas.' };
const conta = () => ({ usuario: 'conta-' + randomUUID().slice(0, 8), senha: randomUUID() });
const falha = status => erro => erro instanceof ErroCais && erro.status === status;

async function ambiente(t, opcoes = {}) {
  const pasta = await mkdtemp(join(tmpdir(), 'cais-'));
  const caminho = join(pasta, 'dados.sqlite');
  let servidor;
  let origem;
  async function fechar() {
    if (servidor?.listening) await new Promise(ok => servidor.close(ok));
  }
  t.after(async () => { await fechar(); await rm(pasta, { recursive: true, force: true }); });
  async function reiniciar() {
    await fechar();
    servidor = await iniciar({ porta: 0, caminho, ...opcoes });
    assert.equal(servidor.address().address, '127.0.0.1');
    origem = 'http://127.0.0.1:' + servidor.address().port;
  }
  await reiniciar();
  function navegador() {
    let cookie = '';
    let ultimo = '';
    async function enviar(rota, opcoes = {}) {
      const headers = { origin: origem, cookie, ...opcoes.headers };
      const resultado = await fetch(origem + rota, { ...opcoes, headers });
      ultimo = resultado.headers.get('set-cookie');
      if (ultimo) cookie = ultimo.split(';')[0];
      return resultado;
    }
    return { api: criarCais(enviar), enviar, cookie: () => cookie, recebido: () => ultimo };
  }
  return { caminho, navegador, reiniciar };
}

test('entrega somente a interface prevista, bloqueia outras origens e limita o corpo', async t => {
  const { navegador } = await ambiente(t);
  const { enviar } = navegador();
  for (const arquivo of ['/', '/app.mjs', '/cais.css']) {
    const resposta = await enviar(arquivo);
    assert.equal(resposta.status, 200);
    assert.match(resposta.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.ok((await resposta.text()).length > 100);
  }
  for (const caminho of ['/servidor.mjs', '/dados.sqlite', '/react/cais.ts']) {
    assert.equal((await enviar(caminho)).status, 404);
  }
  const login = (body, headers) => enviar('/api/login', {
    method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body
  }).then(res => res.status);
  assert.equal(await login('{}', { origin: 'http://127.0.0.1:3000' }), 403);
  assert.equal(await login('{}', { origin: '' }), 403);
  assert.equal(await login('{}', { 'content-type': 'text/plain' }), 415);
  assert.equal(await login('{'), 400);
  assert.equal(await login(' '.repeat(16385)), 413);
  assert.equal(await login(JSON.stringify({ ...conta(), senha: '' })), 422);
  assert.equal(await login(JSON.stringify({ ...conta(), admin: true })), 400);
});

test('cadastro, reabertura do arquivo, logout, login, expiração e rotação da sessão', async t => {
  let tempo = Date.now();
  const { navegador, reiniciar, caminho } = await ambiente(t, { agora: () => tempo });
  const a = navegador();
  const dados = conta();
  await assert.rejects(a.api.sessao(), falha(401));
  const { usuario } = await a.api.cadastrar(dados);
  assert.equal(usuario, dados.usuario);
  assert.match(a.recebido(), /HttpOnly; SameSite=Strict; Path=\/api; Max-Age=28800/);
  const cookie = a.cookie();
  const db = new DatabaseSync(caminho, { readOnly: true });
  try {
    assert.notEqual(db.prepare('SELECT chave FROM sessoes').get().chave, cookie.split('=')[1]);
    assert.equal(db.prepare('SELECT length(senha_hash) AS bytes FROM contas').get().bytes, 64);
  } finally { db.close(); }
  await assert.rejects(a.api.cadastrar(dados), falha(409));
  const item = await a.api.criar(usuario, pedido, randomUUID());
  await reiniciar();
  assert.deepEqual((await a.api.listar(usuario)).itens, [item]);
  await a.api.entrar(dados);
  assert.notEqual(a.cookie(), cookie);
  const revogado = antigo => a.enviar('/api/sessao', { headers: { cookie: antigo } }).then(res => res.status);
  assert.equal(await revogado(cookie), 401);
  const anterior = a.cookie();
  await a.api.sair(usuario);
  assert.match(a.recebido(), /Max-Age=0/);
  assert.equal(await revogado(anterior), 401);
  await assert.rejects(a.api.entrar({ ...dados, senha: randomUUID() }), falha(401));
  await a.api.entrar(dados);
  assert.deepEqual(await a.api.sessao(), { usuario });
  tempo += 8 * 60 * 60 * 1000;
  await assert.rejects(a.api.sessao(), falha(401));
});

test('uma aba desatualizada não encerra a sessão de outra conta no mesmo navegador', async t => {
  const { navegador } = await ambiente(t);
  const perfil = navegador();
  const abaAntiga = perfil.api;
  const abaAtual = criarCais(perfil.enviar);
  const { usuario: ana } = await abaAntiga.cadastrar(conta());
  assert.deepEqual(await abaAtual.sessao(), { usuario: ana });
  await abaAtual.sair(ana);
  const { usuario: bia } = await abaAtual.cadastrar(conta());
  const cookieBia = perfil.cookie();

  const semNome = await perfil.enviar('/api/logout', { method: 'POST' });
  assert.equal(semNome.status, 400);
  assert.equal(semNome.headers.get('set-cookie'), null);
  const direto = await perfil.enviar('/api/logout', { method: 'POST', headers: { 'X-Cais-Usuario': ana } });
  assert.equal(direto.status, 401);
  assert.equal(direto.headers.get('set-cookie'), null);
  await assert.rejects(abaAntiga.sair(ana), falha(401));
  assert.equal(perfil.recebido(), null);
  assert.equal(perfil.cookie(), cookieBia);
  assert.deepEqual(await abaAtual.sessao(), { usuario: bia });

  assert.deepEqual(await abaAtual.sair(bia), { saiu: true });
  assert.match(perfil.recebido(), /Max-Age=0/);
  await assert.rejects(abaAtual.sessao(), falha(401));
  assert.deepEqual(await abaAtual.sair(bia), { saiu: true });
  assert.equal(perfil.recebido(), null);
});

test('briefing salvo seguido por erro na lista orienta a pessoa conforme a sessão', async () => {
  const script = await readFile(new URL('./public/app.mjs', import.meta.url), 'utf8');
  for (const status of [401, 503]) {
    const elementos = {};
    let fim = Promise.withResolvers();
    const documento = {
      getElementById(id) {
        return elementos[id] ??= {
          reset() {}, toggleAttribute() {}, scrollIntoView() {},
          replaceChildren(...itens) { this.itens = itens; }
        };
      },
      querySelectorAll: () => [{ set disabled(valor) { if (!valor) fim.resolve(); } }]
    };
    let salvou = false;
    async function enviar(url, opcoes) {
      if (url === '/api/sessao') return Response.json({ usuario: 'ana' });
      if (opcoes.method === 'POST' && url === '/api/briefings') {
        salvou = true;
        return Response.json(pedido, { status: 201 });
      }
      return salvou ? Response.json({ erro: 'Falha ao listar.' }, { status }) : Response.json({ itens: [] });
    }
    runInNewContext(script, {
      document: documento, fetch: enviar, crypto: { randomUUID }, AbortSignal,
      FormData: class { *[Symbol.iterator]() { yield* Object.entries(pedido); } }
    });
    await fim.promise;
    assert.equal(elementos.painel.hidden, false);
    elementos.itens.itens = ['briefing antigo'];
    fim = Promise.withResolvers();
    elementos.novo.onsubmit({ preventDefault() {} });
    await fim.promise;
    const mensagem = status === 401 ? 'Briefing salvo. Entre novamente para vê-lo.' : 'Briefing salvo. Atualize a lista para vê-lo.';
    assert.ok(salvou);
    assert.equal(elementos.aviso.textContent, mensagem);
    assert.equal(elementos.painel.hidden, status === 401);
    assert.equal(elementos.acesso.hidden, status !== 401);
    if (status === 401) assert.deepEqual(elementos.itens.itens, []);

    const api = criarCais(enviar);
    await api.criar('ana', pedido, randomUUID());
    const retorno = atualizarAposSalvar(async () => { await api.listar('ana'); });
    if (status === 401) {
      await assert.rejects(retorno, erro => falha(401)(erro) && erro.message === mensagem);
    } else assert.equal(await retorno, mensagem);
  }
});

test('duas contas isoladas, inclusive por URL direta, revisão concorrente e reenvio simultâneo', async t => {
  const { navegador } = await ambiente(t, { origemProxy: 'http://127.0.0.1:3000' });
  const a = navegador();
  const b = navegador();
  const { usuario: ana } = await a.api.cadastrar(conta());
  const { usuario: bia } = await b.api.cadastrar(conta());
  const chave = randomUUID();
  await assert.rejects(a.api.criar(ana, pedido, ''), falha(400));
  await assert.rejects(a.api.criar(ana, { ...pedido, dono: 2 }, chave), falha(400));
  await assert.rejects(a.api.criar(ana, { ...pedido, resumo: '  ' }, chave), falha(422));
  const gravar = () => a.api.criar(ana, pedido, chave);
  const [item, copia] = await Promise.all([gravar(), gravar()]);
  assert.deepEqual(copia, item);
  assert.deepEqual((await a.api.listar(ana)).itens, [item]);
  assert.deepEqual((await b.api.listar(bia)).itens, []);
  await assert.rejects(a.api.listar(bia), falha(401));
  await assert.rejects(a.api.criar(ana, { ...pedido, resumo: 'mudou' }, chave), falha(409));
  assert.notEqual((await b.api.criar(bia, pedido, chave)).id, item.id);
  const url = '/api/briefings/' + item.id;
  assert.equal((await b.enviar(url)).status, 404);
  await assert.rejects(b.api.mover(bia, item, 'entregue'), falha(404));
  await assert.rejects(a.api.mover(ana, item, 'desconhecida'), falha(422));
  const atualizado = await a.api.mover(ana, item, 'producao');
  assert.equal(atualizado.revisao, 2);
  assert.equal(atualizado.etapa, 'producao');
  await assert.rejects(a.api.mover(ana, item, 'entregue'), falha(409));
  assert.deepEqual(await (await a.enviar(url)).json(), atualizado);
  assert.deepEqual(await gravar(), atualizado);
  assert.equal((await a.enviar(url, { method: 'DELETE' })).status, 405);
  const sairProxy = await a.enviar('/api/logout', { method: 'POST', headers: { origin: 'http://127.0.0.1:3000', 'X-Cais-Usuario': ana } });
  assert.equal(sairProxy.status, 200);
});

test('integração opcional com respostas simuladas, sem conexão de saída', async () => {
  const origem = 'http://127.0.0.1:9001';
  const nomes = await consultarClientes({ origem, enviar: async (url, opcoes) => {
    assert.equal(url.href, origem + '/clientes');
    assert.equal(opcoes.redirect, 'error');
    assert.equal(opcoes.credentials, 'omit');
    assert.ok(opcoes.signal instanceof AbortSignal);
    return Response.json([{ nome: ' Oficina ' }]);
  } });
  assert.deepEqual(nomes, ['Oficina']);
  await assert.rejects(consultarClientes({ origem: 'https://example.invalid', enviar: assert.fail }), /local/);
  await assert.rejects(consultarClientes({ origem, enviar: async () => Response.json([{}]) }), /inválida/);
  await assert.rejects(consultarClientes({ origem, enviar: async () => new Response(null, { status: 503 }) }), /503/);
  const aguardar = (_, { signal }) => new Promise((ok, falhou) => {
    const temporizador = setTimeout(() => ok(Response.json([])), 500);
    signal.addEventListener('abort', () => { clearTimeout(temporizador); falhou(signal.reason); });
  });
  await assert.rejects(consultarClientes({ origem, enviar: aguardar, prazo: 10 }), { name: 'TimeoutError' });
});
