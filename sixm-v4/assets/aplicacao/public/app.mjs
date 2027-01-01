const el = id => document.getElementById(id);
const conta = el('conta');
const novo = el('novo');
let cadastro = false;
let usuario = '';
let pendente;
let ocupado = false;
const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });
function aviso(mensagem, erro = false) {
  el('aviso').toggleAttribute('data-erro', erro);
  el('aviso').textContent = mensagem;
  if (erro) el('aviso').scrollIntoView({ block: 'nearest' });
}
function mostrar(nome) {
  usuario = nome;
  el('autor').textContent = nome;
  el('acesso').hidden = Boolean(nome);
  el('painel').hidden = el('sair').hidden = !nome;
  conta.reset();
  novo.reset();
  el('itens').replaceChildren();
  el('contagem').textContent = 'Briefings';
  pendente = undefined;
}
async function api(rota, metodo = 'GET', dados, chave) {
  const headers = {};
  if (usuario) headers['X-Cais-Usuario'] = usuario;
  if (dados) headers['Content-Type'] = 'application/json';
  if (chave) headers['Idempotency-Key'] = chave;
  let resposta;
  try {
    resposta = await fetch('/api/' + rota, {
      method: metodo, headers, body: JSON.stringify(dados), signal: AbortSignal.timeout(12000)
    });
  } catch {
    throw new Error('Sem resposta do servidor. Confira a conexão e tente de novo.');
  }
  if (resposta.status === 401 && usuario) mostrar('');
  const json = await resposta.json();
  if (!resposta.ok) {
    throw new Error(json.erro || 'Não foi possível concluir o pedido.');
  }
  return json;
}
async function executar(tarefa) {
  if (ocupado) return;
  ocupado = true;
  const controles = document.querySelectorAll('input, textarea, select, button');
  controles.forEach(no => { no.disabled = true; });
  aviso('Aguarde…');
  try { aviso(await tarefa() || ''); }
  catch (erro) { aviso(erro.message, true); }
  finally {
    ocupado = false;
    controles.forEach(no => { no.disabled = false; });
  }
}
function cartao(item) {
  const no = el('cartao').content.firstElementChild.cloneNode(true);
  no.dataset.etapa = item.etapa;
  no.querySelector('.rotulo').textContent = item.cliente;
  no.querySelector('h3').textContent = item.projeto;
  no.querySelector('.pedido').textContent = item.resumo;
  const hora = no.querySelector('time');
  hora.dateTime = item.atualizado;
  hora.textContent = data.format(new Date(item.atualizado));
  const select = no.querySelector('select');
  select.setAttribute('aria-label', 'Etapa de ' + item.projeto + ' de ' + item.cliente);
  select.value = item.etapa;
  select.onchange = () => executar(async () => {
    try {
      const atualizado = await api('briefings/' + item.id, 'PATCH', { etapa: select.value, revisao: item.revisao });
      const proximo = cartao(atualizado);
      no.replaceWith(proximo);
      proximo.querySelector('select').focus();
      return 'Etapa atualizada.';
    } catch (erro) { select.value = item.etapa; throw erro; }
  });
  return no;
}
async function listar() {
  const { itens } = await api('briefings');
  el('contagem').textContent = itens.length === 1 ? '1 briefing' : itens.length + ' briefings';
  el('itens').replaceChildren(...itens.map(cartao));
  if (!itens.length) el('itens').textContent = 'Seu primeiro pedido aparecerá aqui.';
}
el('trocar').onclick = () => {
  cadastro = !cadastro;
  el('modo').textContent = el('entrar').textContent = cadastro ? 'Criar conta local' : 'Entrar';
  el('trocar').textContent = cadastro ? 'Já tenho uma conta' : 'Criar conta local';
  conta.elements.senha.autocomplete = cadastro ? 'new-password' : 'current-password';
  conta.elements.senha.value = '';
  conta.elements.usuario.focus();
  aviso('');
};
conta.onsubmit = evento => {
  evento.preventDefault();
  const dados = Object.fromEntries(new FormData(conta));
  executar(async () => {
    const sessao = await api(cadastro ? 'cadastro' : 'login', 'POST', dados);
    mostrar(sessao.usuario);
    if (cadastro) el('trocar').onclick();
    el('boas-vindas').focus();
    await listar();
  });
};
novo.onsubmit = evento => {
  evento.preventDefault();
  const dados = Object.fromEntries(new FormData(novo));
  const envio = JSON.stringify(dados);
  if (pendente?.envio !== envio) pendente = { envio, chave: crypto.randomUUID() };
  executar(async () => {
    await api('briefings', 'POST', dados, pendente.chave);
    pendente = undefined;
    novo.reset();
    try { await listar(); }
    catch {
      throw new Error(usuario
        ? 'Briefing salvo. Atualize a lista para vê-lo.'
        : 'Briefing salvo. Entre novamente para vê-lo.');
    }
    return 'Briefing salvo.';
  });
};
el('atualizar').onclick = () => executar(listar);
el('sair').onclick = () => executar(async () => {
  await api('logout', 'POST');
  mostrar('');
  return 'Você saiu da conta.';
});
executar(async () => {
  try {
    const sessao = await api('sessao');
    mostrar(sessao.usuario);
  } catch (erro) {
    mostrar('');
    if (erro.message === 'Entre para continuar.') return '';
    throw erro;
  }
  await listar();
});
