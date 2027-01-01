/** Adaptador opcional para uma API local. O servidor do Cais não o importa. */
export async function consultarClientes({ origem, enviar = fetch, prazo = 2500 }) {
  const base = new URL(origem);
  if (base.origin !== origem || base.protocol !== 'http:' || base.hostname !== '127.0.0.1' || !base.port) {
    throw new TypeError('Configure uma origem HTTP local com porta.');
  }
  if (!Number.isInteger(prazo) || prazo < 1 || prazo > 30000) throw new RangeError('Prazo inválido.');
  const resposta = await enviar(new URL('/clientes', base), {
    method: 'GET', headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(prazo), redirect: 'error', credentials: 'omit'
  });
  if (!resposta.ok) throw new Error('Serviço de clientes indisponível (' + resposta.status + ').');
  const dados = await resposta.json();
  if (!Array.isArray(dados) || dados.length > 1000 || !dados.every(item =>
    typeof item?.nome === 'string' && item.nome.trim().length && item.nome.length <= 80)) {
    throw new TypeError('Lista de clientes inválida.');
  }
  return dados.map(item => item.nome.trim());
}
