export interface Materiale {
  nome: string
  /** Dove si apre: chi clicca sa già in quale strumento finisce. */
  dove: string
  cosa: string
  url: string
}

const WORKING_FILE = 'LxU4kWp7BgGBWJ6rb4oWIy/JetHR---Working-file'

export const PRESENTAZIONE: Materiale = {
  nome: 'Presentazione',
  dove: 'Figma',
  cosa: 'Il progetto in 18 slide',
  url: `https://www.figma.com/proto/${WORKING_FILE}?page-id=162-613&node-id=166-613&starting-point-node-id=166-613&scaling=contain&content-scaling=fixed&hide-ui=1`,
}

/** Stessi nomi di 00 Leggimi in Figma e dell’ultima slide della presentazione. */
export const FILE: Materiale[] = [
  {
    nome: 'Schermate',
    dove: 'Figma',
    cosa: 'Razionale, flussi, stati, edge case',
    url: `https://www.figma.com/design/${WORKING_FILE}?node-id=0-1`,
  },
  {
    nome: 'Library',
    dove: 'Figma',
    cosa: 'HeroUI con i colori di Jet HR',
    url: 'https://www.figma.com/design/8dAHEuLCx4Fa9rRJ0iaxbg/HeroUI-Figma-Kit-V3--Community---Copy-?node-id=13115-1580',
  },
  {
    nome: 'Ricerca e flussi',
    dove: 'FigJam',
    cosa: 'Benchmark, architettura, Crazy 8',
    url: 'https://www.figma.com/board/H52vwFk5qOkONGrT6X1Bps/Discovery-and-Research',
  },
  {
    nome: 'Codice',
    dove: 'GitHub',
    cosa: 'React, TypeScript e HeroUI',
    url: 'https://github.com/enricorizzetto25/jethr-ferie',
  },
]
