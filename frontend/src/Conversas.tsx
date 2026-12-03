import { useCallback, useEffect, useRef, useState } from 'react'
import BotaoLuz from './BotaoLuz'
import Icone from './Icone'
import Vazio from './Vazio'
import type { Conversa, Evento, Mensagem, Pessoa } from './useChat'

const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

const inicial = (nome: string) => (nome.trim()[0] ?? '?').toUpperCase()

/* O rótulo de uma conversa: o nome do grupo, ou o apelido/nome do outro.
   Conversa direta não tem nome guardado — quem monta é a tela, porque é
   ela que sabe quem está olhando.                                      */
const rotulo = (c: Conversa) =>
  c.tipo === 'grupo' ? (c.nome ?? 'Grupo') : (c.outro?.apelido || c.outro?.nome || 'Conversa')

const chamar = (p: Pessoa) => p.apelido || p.nome

const porNome = (a: Pessoa, b: Pessoa) => a.nome.localeCompare(b.nome, 'pt-BR')

function Retrato({ de, tamanho }: { de: Pessoa | null; tamanho: 'p' | 'g' }) {
  const classe = tamanho === 'p' ? 'conv-foto' : 'conv-foto grande'
  if (!de) return <span className={classe}>#</span>
  if (!de.foto_em) return <span className={classe}>{inicial(de.nome)}</span>
  return (
    <img
      className={classe}
      alt=""
      src={`/api/usuarios/${de.id}/foto?v=${Date.parse(de.foto_em)}`}
    />
  )
}

/* As duas listas do GET /api/contatos. `suporte` não sai da agenda: o
   servidor calcula pelo papel, e por isso toda conta nova já nasce com
   o suporte aqui sem ninguém ter salvado nada.                        */
type Contatos = { suporte: Pessoa[]; meus: Pessoa[] }

type Aba = 'conversas' | 'contatos'

type Props = {
  euId: number
  conversas: Conversa[] | null
  erro: boolean
  chegou: Evento | null
  recarregar: () => void
  marcarLido: (conversaId: number, ate: number) => void
  aoVoltar: () => void
}

export default function Conversas({
  euId, conversas, erro, chegou, recarregar, marcarLido, aoVoltar,
}: Props) {
  const [abertaId, setAbertaId] = useState<number | null>(null)
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null)
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState('')

  /* Quem ainda não tem conversa nenhuma cai direto nos contatos: é lá que
     está o suporte, por onde quase todo mundo começa.                   */
  const [aba, setAba] = useState<Aba>(() => (conversas?.length === 0 ? 'contatos' : 'conversas'))
  const [contatos, setContatos] = useState<Contatos | null>(null)
  const [erroContatos, setErroContatos] = useState(false)
  const [avisoContatos, setAvisoContatos] = useState('')
  /* O id que está indo ou voltando do servidor. Segura o duplo clique:
     enquanto ele não responde, o mesmo botão não dispara de novo.      */
  const [mexendo, setMexendo] = useState<number | null>(null)

  const [adicionando, setAdicionando] = useState(false)
  const [busca, setBusca] = useState('')
  const [pessoas, setPessoas] = useState<Pessoa[] | null>(null)

  const fim = useRef<HTMLDivElement>(null)
  const aberta = conversas?.find((c) => c.id === abertaId) ?? null

  /* ── carregar a conversa aberta ─────────────────────────────── */
  useEffect(() => {
    if (abertaId === null) { setMensagens(null); return }

    let vivo = true
    setMensagens(null)
    fetch(`/api/conversas/${abertaId}/mensagens`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { if (vivo) setMensagens(d.mensagens) })
      .catch(() => { if (vivo) setMensagens([]) })

    return () => { vivo = false }   // resposta atrasada não escreve em tela que saiu
  }, [abertaId])

  /* ── mensagem que chegou pelo stream ────────────────────────── */
  useEffect(() => {
    if (!chegou || chegou.conversa_id !== abertaId) return

    setMensagens((antes) => {
      if (!antes) return antes
      if (antes.some((m) => m.id === chegou.id)) return antes   // já estava (eu mesmo mandei)
      return [...antes, {
        id: chegou.id,
        corpo: chegou.corpo,
        criada_em: chegou.criada_em,
        autor_id: chegou.autor_id,
        autor_nome: null,
        autor_apelido: null,
      }]
    })
  }, [chegou, abertaId])

  /* ── marcar lido ─────────────────────────────────────────────
     Vale para abrir a conversa E para mensagem que chega com ela já
     aberta: se está na tela, está lido.                             */
  useEffect(() => {
    if (!aberta || !mensagens?.length) return
    const ultima = mensagens[mensagens.length - 1].id
    if (ultima > aberta.lido_ate) marcarLido(aberta.id, ultima)
  }, [aberta, mensagens, marcarLido])

  /* rola para o fim quando a lista cresce */
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end' }) }, [mensagens])

  /* ── a agenda ────────────────────────────────────────────────── */
  useEffect(() => {
    let vivo = true
    fetch('/api/contatos')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Contatos) => { if (vivo) setContatos(d) })
      .catch(() => { if (vivo) setErroContatos(true) })
    return () => { vivo = false }
  }, [])

  /* ── buscar pessoas para adicionar ───────────────────────────── */
  useEffect(() => {
    if (!adicionando) return
    let vivo = true
    const t = setTimeout(() => {
      fetch(`/api/pessoas?busca=${encodeURIComponent(busca)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => { if (vivo) setPessoas(d.pessoas) })
        .catch(() => { if (vivo) setPessoas([]) })
    }, 250)   // espera a digitação parar antes de perguntar ao servidor
    return () => { vivo = false; clearTimeout(t) }
  }, [adicionando, busca])

  /* Quem já aparece em alguma das duas listas. Na busca, essas pessoas
     ganham "Na agenda" no lugar do botão de adicionar.                */
  const naAgenda = new Set(
    [...(contatos?.suporte ?? []), ...(contatos?.meus ?? [])].map((p) => p.id),
  )

  /* Abrir com quem já tem conversa devolve a MESMA conversa: o servidor
     trava o par antes de criar (pg_advisory_xact_lock), então clicar no
     contato é sempre seguro.                                          */
  const abrirCom = useCallback(async (pessoaId: number) => {
    try {
      const r = await fetch('/api/conversas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ com: pessoaId }),
      })
      if (!r.ok) return
      const d = await r.json()
      recarregar()
      setAbertaId(d.id)
      setAba('conversas')
    } catch { /* a lista continua como está */ }
  }, [recarregar])

  const adicionar = async (p: Pessoa) => {
    if (mexendo !== null) return
    setMexendo(p.id)
    setAvisoContatos('')
    try {
      const r = await fetch(`/api/contatos/${p.id}`, { method: 'PUT' })
      if (!r.ok) throw new Error('put')
      setContatos((c) => c && { ...c, meus: [...c.meus.filter((x) => x.id !== p.id), p].sort(porNome) })
    } catch {
      setAvisoContatos(`Não deu para adicionar ${chamar(p)}. Tente de novo.`)
    } finally {
      setMexendo(null)
    }
  }

  const remover = async (p: Pessoa) => {
    if (mexendo !== null) return
    setMexendo(p.id)
    setAvisoContatos('')
    try {
      const r = await fetch(`/api/contatos/${p.id}`, { method: 'DELETE' })
      if (!r.ok) throw new Error('delete')
      setContatos((c) => c && { ...c, meus: c.meus.filter((x) => x.id !== p.id) })
    } catch {
      setAvisoContatos(`Não deu para remover ${chamar(p)}. Tente de novo.`)
    } finally {
      setMexendo(null)
    }
  }

  const enviar = useCallback(async () => {
    const corpo = texto.trim()
    if (!corpo || abertaId === null || enviando) return

    setEnviando(true)
    setErroEnvio('')
    try {
      const r = await fetch(`/api/conversas/${abertaId}/mensagens`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ corpo }),
      })
      if (!r.ok) { setErroEnvio('Não deu para enviar. Tente de novo.'); return }
      const m = await r.json()
      setTexto('')
      /* o stream também vai trazer esta mensagem; o filtro por id lá em
         cima impede que ela apareça duas vezes */
      setMensagens((antes) => (antes ?? []).some((x) => x.id === m.id)
        ? antes
        : [...(antes ?? []), { ...m, autor_nome: null, autor_apelido: null }])
    } catch {
      setErroEnvio('Não deu para enviar. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }, [texto, abertaId, enviando])

  return (
    <section className="conv">
      <div className="conv-topo">
        <h2>Conversas</h2>
        <button type="button" className="btn" onClick={aoVoltar}>Voltar</button>
      </div>

      {erro && <div className="aviso erro">Não foi possível carregar suas conversas.</div>}

      <div className="conv-corpo">
        {/* ── coluna da esquerda ───────────────────────────────── */}
        <aside className="conv-lista">
          {/* aria-pressed, não role="tab": são dois botões de alternar, e
              assim o Tab passa pelos dois sem precisar programar as setas */}
          <div className="conv-abas" role="group" aria-label="Mostrar">
            <button
              type="button"
              className="conv-aba"
              aria-pressed={aba === 'conversas'}
              onClick={() => setAba('conversas')}
            >Conversas</button>
            <button
              type="button"
              className="conv-aba"
              aria-pressed={aba === 'contatos'}
              onClick={() => setAba('contatos')}
            >Contatos</button>
          </div>

          {aba === 'conversas' ? (
            <>
              {conversas === null && !erro && <p className="conv-vazio">Carregando…</p>}

              {conversas?.length === 0 && (
                <Vazio
                  compacto
                  icone="conversas"
                  titulo="Nenhuma conversa ainda"
                  acao={
                    <button type="button" className="btn" onClick={() => setAba('contatos')}>
                      Ver contatos
                    </button>
                  }
                >
                  Escolha alguém nos contatos para começar.
                </Vazio>
              )}

              {conversas?.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  className={c.id === abertaId ? 'conv-item aberta' : 'conv-item'}
                  onClick={() => setAbertaId(c.id)}
                >
                  <Retrato de={c.outro} tamanho="p" />
                  <span className="conv-meio">
                    <span className="conv-nome">{rotulo(c)}</span>
                    <span className="conv-previa">
                      {c.ultima ? c.ultima.corpo : 'Sem mensagens ainda'}
                    </span>
                  </span>
                  {c.nao_lidas > 0 && <span className="conv-badge">{c.nao_lidas}</span>}
                </button>
              ))}
            </>

          ) : adicionando ? (

            <div className="conv-busca">
              <div className="conv-busca-topo">
                <input
                  autoFocus
                  aria-label="Buscar pessoa pelo nome"
                  placeholder="Buscar pelo nome"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={() => { setAdicionando(false); setBusca('') }}
                >Concluir</button>
              </div>

              {avisoContatos && <div className="aviso erro">{avisoContatos}</div>}
              {pessoas === null && <p className="conv-vazio">Carregando…</p>}
              {pessoas?.length === 0 && <p className="conv-vazio">Ninguém com esse nome.</p>}

              {pessoas?.map((p) => (
                <div className="contato-linha" key={p.id}>
                  <Retrato de={p} tamanho="p" />
                  <span className="conv-nome">{chamar(p)}</span>
                  {naAgenda.has(p.id) ? (
                    <span className="contato-tag"><Icone nome="certo" />Na agenda</span>
                  ) : (
                    <button
                      type="button"
                      className="btn contato-add"
                      aria-label={`Adicionar ${chamar(p)}`}
                      disabled={mexendo === p.id}
                      onClick={() => adicionar(p)}
                    >Adicionar</button>
                  )}
                </div>
              ))}
            </div>

          ) : (

            <>
              <BotaoLuz
                className="conv-nova"
                onClick={() => { setAdicionando(true); setPessoas(null); setAvisoContatos('') }}
              >
                Adicionar contato
              </BotaoLuz>

              {avisoContatos && <div className="aviso erro">{avisoContatos}</div>}
              {erroContatos && <div className="aviso erro">Não foi possível carregar seus contatos.</div>}
              {contatos === null && !erroContatos && <p className="conv-vazio">Carregando…</p>}

              {contatos && contatos.suporte.length > 0 && (
                <>
                  <h3 className="conv-rotulo">Suporte</h3>
                  {contatos.suporte.map((p) => (
                    <button
                      type="button"
                      className="conv-item"
                      key={p.id}
                      onClick={() => abrirCom(p.id)}
                    >
                      <Retrato de={p} tamanho="p" />
                      <span className="conv-nome">{chamar(p)}</span>
                    </button>
                  ))}
                </>
              )}

              {contatos && (
                <>
                  <h3 className="conv-rotulo">Seus contatos</h3>
                  {contatos.meus.length === 0 ? (
                    <Vazio compacto icone="contato" titulo="Você não adicionou nenhum contato">
                      Os colegas que você adicionar ficam aqui, a um clique de uma conversa.
                    </Vazio>
                  ) : (
                    contatos.meus.map((p) => (
                      <div className="contato" key={p.id}>
                        <button
                          type="button"
                          className="conv-item"
                          onClick={() => abrirCom(p.id)}
                        >
                          <Retrato de={p} tamanho="p" />
                          <span className="conv-nome">{chamar(p)}</span>
                        </button>
                        <button
                          type="button"
                          className="contato-tirar"
                          title="Remover dos contatos"
                          aria-label={`Remover ${chamar(p)} dos contatos`}
                          disabled={mexendo === p.id}
                          onClick={() => remover(p)}
                        ><Icone nome="fechar" /></button>
                      </div>
                    ))
                  )}
                </>
              )}
            </>
          )}
        </aside>

        {/* ── coluna da direita ────────────────────────────────── */}
        <div className="conv-aberta">
          {!aberta ? (
            <div className="conv-centro">
              <Vazio icone="conversas" titulo="Nenhuma conversa aberta">
                Escolha uma conversa ou um contato à esquerda.
              </Vazio>
            </div>
          ) : (
            <>
              <header className="conv-cabeca">
                <Retrato de={aberta.outro} tamanho="g" />
                <div>
                  <strong>{rotulo(aberta)}</strong>
                  {aberta.tipo === 'grupo' && <small>grupo</small>}
                </div>
              </header>

              <div className="conv-fluxo">
                {mensagens === null && <p className="conv-vazio">Carregando…</p>}
                {mensagens?.length === 0 && (
                  <p className="conv-vazio">Nenhuma mensagem ainda. Diga alguma coisa.</p>
                )}
                {mensagens?.map((m) => (
                  <div
                    className={m.autor_id === euId ? 'msg minha' : 'msg'}
                    key={m.id}
                    title={quando(m.criada_em)}
                  >
                    {aberta.tipo === 'grupo' && m.autor_id !== euId && (
                      <span className="msg-autor">{m.autor_apelido || m.autor_nome}</span>
                    )}
                    <p>{m.corpo}</p>
                    <span className="msg-hora">{hora(m.criada_em)}</span>
                  </div>
                ))}
                <div ref={fim} />
              </div>

              {erroEnvio && <div className="aviso erro">{erroEnvio}</div>}

              <form
                className="conv-escrever"
                onSubmit={(e) => { e.preventDefault(); enviar() }}
              >
                <input
                  placeholder="Escreva aqui"
                  aria-label="Mensagem"
                  value={texto}
                  maxLength={4000}
                  onChange={(e) => setTexto(e.target.value)}
                />
                <BotaoLuz type="submit" disabled={enviando || !texto.trim()}>
                  {enviando ? 'Enviando…' : 'Enviar'}
                </BotaoLuz>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
