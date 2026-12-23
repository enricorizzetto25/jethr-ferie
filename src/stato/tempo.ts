import { eLavorativo, piuGiorni, prossimoLavorativo, type Giorno } from '../dominio/calendario'
import { minutiDi } from '../dominio/formato'

/** Orologio del prototipo: istanti ISO senza fuso, per esempio "2026-12-22T09:41". */
export const giornoDi = (istante: string): Giorno => istante.slice(0, 10)

export const istante = (g: Giorno, minuti: number) =>
  `${g}T${String(Math.floor(minuti / 60)).padStart(2, '0')}:${String(minuti % 60).padStart(2, '0')}`

/** L’HR lavora in orario di ufficio: dopo le 18 la risposta arriva il giorno lavorativo dopo. */
export function dopo(adesso: string, minuti: number): string {
  const g = giornoDi(adesso)
  const t = minutiDi(adesso) + minuti
  if (eLavorativo(g) && t < 18 * 60) return istante(g, t)
  return istante(eLavorativo(g) && minutiDi(adesso) < 9 * 60 ? g : prossimoLavorativo(g), 9 * 60 + 5)
}

/**
 * I calendari di HeroUI cercano «oggi» nell’orologio del computer, che non è il giorno del prototipo:
 * qui lo si sposta. È uno scarto fisso, quindi le durate misurate dalle librerie restano giuste.
 */
const oraVera = Date.now.bind(Date)
export function regolaOrologio(adesso: string) {
  const scarto = new Date(adesso).getTime() - oraVera()
  Date.now = () => oraVera() + scarto
}

export const giornoDopo = (adesso: string) => istante(piuGiorni(giornoDi(adesso), 1), minutiDi(adesso))
