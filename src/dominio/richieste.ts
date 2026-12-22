import { giorniLavorativi, type Giorno } from './calendario'
import { GIORNATA, minutiLavorativi, ORARIO, type Fascia, type Minuti } from './orario'

export type Tipo = 'ferie' | 'permesso'
export type Stato =
  | 'bozza'
  | 'in-attesa'
  | 'approvata'
  | 'respinta'
  | 'annullamento-richiesto'
  | 'annullata'

export type Parte = 'intera' | 'mattina' | 'pomeriggio'

export interface Ferie {
  tipo: 'ferie'
  inizio: Giorno
  fine: Giorno
  /** Primo giorno: intera o pomeriggio. Se il giorno è uno solo, anche mattina. */
  primo: Parte
  /** Ultimo giorno: intera o mattina. Non conta se il giorno è uno solo. */
  ultimo: Parte
}

export interface Permesso {
  tipo: 'permesso'
  giorno: Giorno
  da: Minuti
  a: Minuti
}

export type Assenza = Ferie | Permesso

export type TipoEvento =
  | 'inviata'
  | 'vista'
  | 'approvata'
  | 'respinta'
  | 'annullata'
  | 'annullamento-chiesto'
  | 'annullamento-confermato'
  | 'annullamento-negato'

export interface Evento {
  tipo: TipoEvento
  /** ISO senza fuso, per esempio "2026-12-22T09:41" */
  quando: string
}

export interface Richiesta {
  id: string
  assenza: Assenza
  stato: Stato
  nota?: string
  motivo?: string
  eventi: Evento[]
}

export const inizioDi = (a: Assenza): Giorno => (a.tipo === 'ferie' ? a.inizio : a.giorno)
export const fineDi = (a: Assenza): Giorno => (a.tipo === 'ferie' ? a.fine : a.giorno)

/** Quantità scalata dal saldo: giorni per le ferie, minuti per i permessi. */
export function quantita(a: Assenza): number {
  if (a.tipo === 'permesso') return minutiLavorativi(a)
  const giorni = giorniLavorativi(a.inizio, a.fine).length
  if (a.inizio === a.fine) return a.primo === 'intera' ? giorni : giorni / 2
  return giorni - (a.primo === 'intera' ? 0 : 0.5) - (a.ultimo === 'intera' ? 0 : 0.5)
}

export function parteDelGiorno(f: Ferie, g: Giorno): Parte {
  if (f.inizio === f.fine) return f.primo
  if (g === f.inizio) return f.primo
  if (g === f.fine) return f.ultimo
  return 'intera'
}

/** Ore di un giorno occupate da un’assenza. */
export function fasciaOccupata(a: Assenza, g: Giorno): Fascia | null {
  if (a.tipo === 'permesso') return a.giorno === g ? { da: a.da, a: a.a } : null
  if (g < a.inizio || g > a.fine) return null
  const parte = parteDelGiorno(a, g)
  return parte === 'intera' ? GIORNATA : ORARIO[parte]
}

/** Stati che impegnano il calendario e il saldo. La bozza non impegna niente: l’HR non la vede. */
const IMPEGNANO: readonly Stato[] = ['in-attesa', 'approvata', 'annullamento-richiesto']
export const impegna = (r: Richiesta) => IMPEGNANO.includes(r.stato)

export const eApprovata = (s: Stato) => s === 'approvata' || s === 'annullamento-richiesto'

/**
 * Macchina a stati. Le azioni del dipendente e dell’HR sono separate:
 * dopo l’approvazione il dipendente può solo chiedere l’annullamento (EC 14, A6).
 */
export type Azione =
  | { chi: 'dipendente'; fa: 'invia' | 'annulla' | 'chiedi-annullamento' }
  | { chi: 'hr'; fa: 'vede' | 'approva' | 'conferma-annullamento' | 'nega-annullamento' }
  | { chi: 'hr'; fa: 'respingi'; motivo: string }

const PASSAGGI: Record<Azione['fa'], { da: Stato; a: Stato; evento: TipoEvento }> = {
  invia: { da: 'bozza', a: 'in-attesa', evento: 'inviata' },
  annulla: { da: 'in-attesa', a: 'annullata', evento: 'annullata' },
  'chiedi-annullamento': { da: 'approvata', a: 'annullamento-richiesto', evento: 'annullamento-chiesto' },
  vede: { da: 'in-attesa', a: 'in-attesa', evento: 'vista' },
  approva: { da: 'in-attesa', a: 'approvata', evento: 'approvata' },
  respingi: { da: 'in-attesa', a: 'respinta', evento: 'respinta' },
  'conferma-annullamento': { da: 'annullamento-richiesto', a: 'annullata', evento: 'annullamento-confermato' },
  'nega-annullamento': { da: 'annullamento-richiesto', a: 'approvata', evento: 'annullamento-negato' },
}

export const puo = (r: Richiesta, fa: Azione['fa']) => PASSAGGI[fa].da === r.stato

export function applica(r: Richiesta, azione: Azione, quando: string): Richiesta {
  const p = PASSAGGI[azione.fa]
  if (r.stato !== p.da) return r
  if (azione.fa === 'vede' && r.eventi.some((e) => e.tipo === 'vista')) return r
  if (azione.fa === 'respingi' && !azione.motivo.trim()) return r
  return {
    ...r,
    stato: p.a,
    motivo: azione.fa === 'respingi' ? azione.motivo.trim() : r.motivo,
    eventi: [...r.eventi, { tipo: p.evento, quando }],
  }
}

export interface Conflitto {
  richiesta: Richiesta
  giorni: Giorno[]
}

/** EC 07: richieste che occupano le stesse ore. */
export function conflitti(nuova: Assenza, richieste: readonly Richiesta[], esclusa?: string): Conflitto[] {
  return richieste
    .filter((r) => r.id !== esclusa && impegna(r))
    .map((richiesta) => ({
      richiesta,
      giorni: giorniLavorativi(inizioDi(nuova), fineDi(nuova)).filter((g) => {
        const x = fasciaOccupata(nuova, g)
        const y = fasciaOccupata(richiesta.assenza, g)
        return !!x && !!y && Math.min(x.a, y.a) > Math.max(x.da, y.da)
      }),
    }))
    .filter((c) => c.giorni.length > 0)
}

export const occupateIl = (g: Giorno, richieste: readonly Richiesta[], esclusa?: string): Fascia[] =>
  richieste
    .filter((r) => r.id !== esclusa && impegna(r))
    .map((r) => fasciaOccupata(r.assenza, g))
    .filter((f): f is Fascia => f !== null)
