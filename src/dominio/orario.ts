/** Minuti dalla mezzanotte. */
export type Minuti = number
export interface Fascia {
  da: Minuti
  a: Minuti
}

const ore = (h: number, m = 0) => h * 60 + m

/** A1: orario unico 9:00-18:00, pausa 13:00-14:00. A4: passi di 30 minuti. */
export const ORARIO = {
  mattina: { da: ore(9), a: ore(13) },
  pomeriggio: { da: ore(14), a: ore(18) },
  passo: 30,
} as const

export const FASCE: readonly Fascia[] = [ORARIO.mattina, ORARIO.pomeriggio]
export const PAUSA: Fascia = { da: ORARIO.mattina.a, a: ORARIO.pomeriggio.da }
export const GIORNATA: Fascia = { da: ORARIO.mattina.da, a: ORARIO.pomeriggio.a }

export const comune = (x: Fascia, y: Fascia) => Math.max(0, Math.min(x.a, y.a) - Math.max(x.da, y.da))
export const siToccano = (x: Fascia, y: Fascia) => comune(x, y) > 0

/** Ore di lavoro dentro una fascia: la pausa non si conta (EC 08). */
export const minutiLavorativi = (f: Fascia) => FASCE.reduce((tot, x) => tot + comune(f, x), 0)
export const MINUTI_GIORNATA = minutiLavorativi(GIORNATA)

/** Tutti i passi di lavoro della giornata, per il disegno di «La tua giornata». */
export const PASSI: readonly Fascia[] = FASCE.flatMap((f) => {
  const out: Fascia[] = []
  for (let t = f.da; t < f.a; t += ORARIO.passo) out.push({ da: t, a: t + ORARIO.passo })
  return out
})

const libero = (f: Fascia, occupate: readonly Fascia[]) => !occupate.some((o) => siToccano(f, o))

/** Orari di inizio possibili: solo dentro l’orario e fuori dalle ore già chieste. */
export const inizi = (occupate: readonly Fascia[]) => PASSI.filter((p) => libero(p, occupate)).map((p) => p.da)

/** Orari di fine possibili: dopo l’inizio e senza attraversare ore già chieste. */
export function fini(da: Minuti, occupate: readonly Fascia[]) {
  const limite = Math.min(GIORNATA.a, ...occupate.filter((o) => o.da >= da).map((o) => o.da))
  return PASSI.map((p) => p.a).filter((a) => a > da && a <= limite && libero({ da, a }, occupate))
}

export const giornoPieno = (occupate: readonly Fascia[]) => inizi(occupate).length === 0
