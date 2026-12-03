import type { ReactNode } from 'react'
import Icone, { type NomeIcone } from './Icone'

/* Tela vazia é convite, não lamento. Cada peça tem UM trabalho:
     o ícone diz DE QUE é esta tela,
     o título diz o que falta,
     o texto diz como isso muda,
     a ação (quando existe) é o próximo passo, já ao alcance.

   `compacto` é para colunas estreitas, como a lista do chat: a mesma
   peça com menos ar em volta.                                         */
export default function Vazio({
  icone, titulo, children, acao, compacto = false,
}: {
  icone: NomeIcone
  titulo: string
  children?: ReactNode
  acao?: ReactNode
  compacto?: boolean
}) {
  return (
    <div className={compacto ? 'vazio compacto' : 'vazio'}>
      <span className="vazio-icone"><Icone nome={icone} /></span>
      <p className="vazio-titulo">{titulo}</p>
      {children && <p className="vazio-texto">{children}</p>}
      {acao}
    </div>
  )
}
