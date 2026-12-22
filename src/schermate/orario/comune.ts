import { useState } from 'react'
import type { Giorno } from '../../dominio/calendario'
import { fini, type Fascia, type Minuti } from '../../dominio/orario'

/** Le tre prove per la scelta dell’ora ricevono e restituiscono le stesse cose: si scambiano senza toccare il form. */
export interface PropsOrario {
  aperto: boolean
  cambia: (aperto: boolean) => void
  giorno: Giorno
  da?: Minuti
  a?: Minuti
  occupate: readonly Fascia[]
  /** Il campo che ha aperto il foglio. */
  parte: 'da' | 'a'
  scegli: (orari: { da?: Minuti; a?: Minuti }) => void
  /** «4 h di permesso, restano 21 h 30 min» */
  conta: (da: Minuti, a: Minuti) => string
}

export const vicino = (valori: readonly Minuti[], t: Minuti) =>
  valori.reduce((scelto, v) => (Math.abs(v - t) < Math.abs(scelto - t) ? v : scelto), valori[0])

/** Senza una fine si propone un’ora: è il permesso più breve che ha senso chiedere. */
export const fineProposta = (da: Minuti, occupate: readonly Fascia[], durata = 60) => vicino(fini(da, occupate), da + durata)

/** Stato locale del foglio: riparte da capo a ogni apertura, e chiudere senza confermare non cambia niente. */
export function useAllApertura<T>(aperto: boolean, iniziale: () => T) {
  const [stato, imposta] = useState(iniziale)
  const [prima, segna] = useState(aperto)
  if (prima !== aperto) {
    segna(aperto)
    if (aperto) imposta(iniziale())
  }
  return [stato, imposta] as const
}
