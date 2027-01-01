export type Etapa = 'entrada' | 'producao' | 'entregue'
export type Pedido = { projeto: string; cliente: string; resumo: string }
export type Briefing = Pedido & { id: string; etapa: Etapa; revisao: number; atualizado: string }
export type Conta = { usuario: string }
export type Credenciais = Conta & { senha: string }

export class ErroCais extends Error {
  status: number
  constructor(status: number, mensagem: string) {
    super(mensagem)
    this.status = status
  }
}

// A criação já foi confirmada. Preserve o status 401 para o componente limpar a conta.
export async function atualizarAposSalvar(recarregar: () => Promise<void>): Promise<string> {
  try {
    await recarregar()
    return 'Briefing salvo.'
  } catch (erro) {
    if (erro instanceof ErroCais && erro.status === 401) {
      throw new ErroCais(401, 'Briefing salvo. Entre novamente para vê-lo.')
    }
    return 'Briefing salvo. Atualize a lista para vê-lo.'
  }
}

// O transporte injetável permite testar o cliente sem expor o cookie ao JavaScript do navegador.
export function criarCais(enviar: typeof fetch = fetch) {
  async function pedir<T>(
    caminho: string, method = 'GET', corpo?: object, usuario?: string, chave?: string
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (corpo) headers['Content-Type'] = 'application/json'
    if (chave) headers['Idempotency-Key'] = chave
    if (usuario) headers['X-Cais-Usuario'] = usuario
    const resposta = await enviar('/api/' + caminho, {
      method, headers, body: JSON.stringify(corpo), cache: 'no-store',
      credentials: 'same-origin', signal: AbortSignal.timeout(12000)
    })
    if (!resposta.headers.get('content-type')?.includes('application/json')) {
      throw new ErroCais(resposta.status, 'A origem não respondeu em JSON. Confira o proxy de /api.')
    }
    const dados = await resposta.json()
    if (!resposta.ok) throw new ErroCais(resposta.status, dados.erro || 'Pedido recusado.')
    return dados as T
  }
  return {
    cadastrar: (conta: Credenciais) => pedir<Conta>('cadastro', 'POST', conta),
    entrar: (conta: Credenciais) => pedir<Conta>('login', 'POST', conta),
    sessao: () => pedir<Conta>('sessao'),
    sair: (usuario: string) => pedir<{ saiu: boolean }>('logout', 'POST', undefined, usuario),
    listar: (usuario: string) => pedir<{ itens: Briefing[] }>('briefings', 'GET', undefined, usuario),
    criar: (usuario: string, pedido: Pedido, chave: string) =>
      pedir<Briefing>('briefings', 'POST', pedido, usuario, chave),
    mover: (usuario: string, item: Briefing, etapa: Etapa) =>
      pedir<Briefing>('briefings/' + encodeURIComponent(item.id), 'PATCH', { etapa, revisao: item.revisao }, usuario)
  }
}
