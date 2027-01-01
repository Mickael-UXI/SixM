'use client'

import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { atualizarAposSalvar, criarCais, ErroCais } from './cais'
import type { Briefing, Etapa, Pedido } from './cais'

const api = criarCais()
type Executar = (trabalho: () => Promise<string | void>) => void

export function Cartao({ item, mover }: { item: Briefing; mover: (etapa: Etapa) => void }) {
  return (
    <article>
      <h3>{item.projeto} · {item.cliente}</h3>
      <p>{item.resumo}</p>
      <label>Etapa de {item.projeto}
        <select value={item.etapa} onChange={evento => mover(evento.target.value as Etapa)}>
          <option value="entrada">Entrada</option>
          <option value="producao">Em produção</option>
          <option value="entregue">Entregue</option>
        </select>
      </label>
    </article>
  )
}

export function NovoBriefing({ usuario, executar, recarregar }: {
  usuario: string
  executar: Executar
  recarregar: () => Promise<void>
}) {
  const envio = useRef<{ valor: string; chave: string } | null>(null)
  function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const form = evento.currentTarget
    const dados = new FormData(form)
    const pedido: Pedido = {
      cliente: String(dados.get('cliente')),
      projeto: String(dados.get('projeto')),
      resumo: String(dados.get('resumo'))
    }
    const valor = JSON.stringify(pedido)
    if (envio.current?.valor !== valor) envio.current = { valor, chave: crypto.randomUUID() }
    const { chave } = envio.current
    executar(async () => {
      await api.criar(usuario, pedido, chave)
      envio.current = null
      form.reset()
      return atualizarAposSalvar(recarregar)
    })
  }
  return (
    <form method="post" onSubmit={salvar}>
      <label>Cliente<input name="cliente" required maxLength={80}/></label>
      <label>Projeto<input name="projeto" required maxLength={100}/></label>
      <label>Pedido<textarea name="resumo" required maxLength={2000}/></label>
      <button>Salvar briefing</button>
    </form>
  )
}

export default function Caderno() {
  const [usuario, definirUsuario] = useState('')
  const [itens, listar] = useState<Briefing[]>([])
  const [aviso, avisar] = useState('Consultando sua sessão…')
  const [ocupado, bloquear] = useState(true)
  const [cadastro, cadastrar] = useState(false)
  const ativo = useRef(false)

  useEffect(() => {
    let cancelar = false
    async function iniciar() {
      try {
        const conta = await api.sessao()
        const dados = await api.listar(conta.usuario)
        if (!cancelar) { definirUsuario(conta.usuario); listar(dados.itens); avisar('') }
      } catch (erro) {
        if (!cancelar) avisar(erro instanceof ErroCais && erro.status === 401 ? '' : 'Não foi possível abrir o caderno.')
      } finally { if (!cancelar) bloquear(false) }
    }
    void iniciar()
    return () => { cancelar = true }
  }, [])

  function limpar() { definirUsuario(''); listar([]); cadastrar(false) }
  async function executar(trabalho: () => Promise<string | void>) {
    if (ativo.current) return
    ativo.current = true
    bloquear(true)
    avisar('Aguarde…')
    try { avisar((await trabalho()) || '') }
    catch (erro) {
      if (erro instanceof ErroCais && erro.status === 401 && usuario) limpar()
      avisar(erro instanceof ErroCais ? erro.message : 'Confira a conexão e tente de novo.')
    } finally { ativo.current = false; bloquear(false) }
  }
  function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const dados = new FormData(evento.currentTarget)
    const conta = { usuario: String(dados.get('usuario')), senha: String(dados.get('senha')) }
    void executar(async () => {
      const sessao = await (cadastro ? api.cadastrar : api.entrar)(conta)
      definirUsuario(sessao.usuario)
      listar((await api.listar(sessao.usuario)).itens)
    })
  }
  async function recarregar() { listar((await api.listar(usuario)).itens) }
  return (
    <section aria-label="Caderno de projetos">
      <p role="status">{aviso}</p>
      <fieldset disabled={ocupado}>
        {!usuario ? (
          <form method="post" onSubmit={entrar}>
            <label>Usuário<input name="usuario" required minLength={3} maxLength={32} autoComplete="username"/></label>
            <label>Senha<input key={String(cadastro)} name="senha" required type="password" minLength={12}
              maxLength={128} autoComplete={cadastro ? 'new-password' : 'current-password'}/></label>
            <button>{cadastro ? 'Criar conta' : 'Entrar'}</button>
            <button type="button" onClick={() => cadastrar(!cadastro)}>
              {cadastro ? 'Já tenho conta' : 'Quero criar uma conta'}
            </button>
          </form>
        ) : (
          <>
            <h2>Projetos de {usuario}</h2>
            <button type="button" onClick={() => executar(async () => { await api.sair(usuario); limpar() })}>Sair</button>
            <NovoBriefing usuario={usuario} executar={executar} recarregar={recarregar}/>
            <button type="button" onClick={() => executar(recarregar)}>Atualizar</button>
            {itens.length === 0 && <p>Nenhum briefing na lista.</p>}
            {itens.map(item => (
              <Cartao key={item.id} item={item} mover={etapa => executar(async () => {
                const salvo = await api.mover(usuario, item, etapa)
                listar(atuais => atuais.map(outro => outro.id === salvo.id ? salvo : outro))
                return 'Etapa atualizada.'
              })}/>
            ))}
          </>
        )}
      </fieldset>
    </section>
  )
}
