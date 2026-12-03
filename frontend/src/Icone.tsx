/* Ícones: um traço só, 24x24, herdando a cor do texto. Ficam num mapa
   porque desenho é dado, não marcação — e assim a sidebar não vira um
   paredão de <svg> no meio do JSX.

   Moram em arquivo próprio desde que o Conversas.tsx também precisou
   deles (03/12/2026). O `satisfies` confere o formato SEM apagar os
   nomes: o TS continua sabendo que existe "entrada" e não existe
   "entrda", e o erro aparece no build em vez de um ícone em branco.  */
const TRACOS = {
  grupo: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M2 21v-1a6 6 0 0 1 6-6h2', 'M17 14v6', 'M14 17h6'],
  chamados: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
  entrada: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'],
  automacoes: ['M13 2 3 14h9l-1 8 10-12h-9l1-8z'],
  conversas: ['M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 0 1 4 11.5a8.4 8.4 0 0 1 8.5-8.4h.5a8.4 8.4 0 0 1 8 8.4z'],

  perfil: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8'],
  conta: ['M12 3 4 6v5c0 4.5 3.2 8.6 8 10 4.8-1.4 8-5.5 8-10V6l-8-3z', 'M9.5 12l1.8 1.8 3.5-3.6'],
  aparencia: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', 'M12 3v18a9 9 0 0 0 0-18'],
  favoritos: ['M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z'],
  ajuda: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', 'M9.6 9.4a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.3-2.4 3.8', 'M12 17h.01'],

  contato: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8', 'M19 8v6', 'M22 11h-6'],
  baixar: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  externo: ['M15 3h6v6', 'M10 14 21 3', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'],
  copiar: ['M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2z', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
  certo: ['M20 6 9 17l-5-5'],
  fechar: ['M18 6 6 18', 'M6 6l12 12'],
} satisfies Record<string, string[]>

export type NomeIcone = keyof typeof TRACOS

export default function Icone({ nome }: { nome: NomeIcone }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRACOS[nome].map((d) => <path d={d} key={d} />)}
    </svg>
  )
}
