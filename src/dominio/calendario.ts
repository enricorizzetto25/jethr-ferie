import { CalendarDate, getDayOfWeek, parseDate } from '@internationalized/date'

/** Data in formato ISO, per esempio "2027-02-15". Si confronta come testo. */
export type Giorno = string

export const aData = (g: Giorno) => parseDate(g)
export const aGiorno = (d: { toString(): string }): Giorno => d.toString().slice(0, 10)

export const piuGiorni = (g: Giorno, n: number): Giorno => aGiorno(aData(g).add({ days: n }))
export const primoDelMese = (g: Giorno): Giorno => `${g.slice(0, 7)}-01`
export const primoDelMeseDopo = (g: Giorno): Giorno => aGiorno(aData(primoDelMese(g)).add({ months: 1 }))
export const primoDelMesePrima = (g: Giorno): Giorno => aGiorno(aData(primoDelMese(g)).subtract({ months: 1 }))
export const annoDi = (g: Giorno) => Number(g.slice(0, 4))

/** 0 = lunedì, 6 = domenica */
export const giornoSettimana = (g: Giorno) => getDayOfWeek(aData(g), 'it-IT', 'mon')

/** Domenica di Pasqua, calcolo gregoriano di Meeus. */
export function pasqua(anno: number): Giorno {
  const a = anno % 19
  const b = Math.floor(anno / 100)
  const c = anno % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mese = Math.floor((h + l - 7 * m + 114) / 31)
  const giorno = ((h + l - 7 * m + 114) % 31) + 1
  return aGiorno(new CalendarDate(anno, mese, giorno))
}

const FISSI: [string, string, number?][] = [
  ['01-01', 'Capodanno'],
  ['01-06', 'Epifania'],
  ['04-25', 'Festa della Liberazione'],
  ['05-01', 'Festa del lavoro'],
  ['06-02', 'Festa della Repubblica'],
  ['08-15', 'Ferragosto'],
  // Festa nazionale di nuovo dal 2026: legge 8 ottobre 2025, n. 151
  ['10-04', 'San Francesco', 2026],
  ['11-01', 'Ognissanti'],
  ['12-08', 'Immacolata'],
  ['12-25', 'Natale'],
  ['12-26', 'Santo Stefano'],
]

const memoria = new Map<number, Map<Giorno, string>>()

/** Festivi nazionali italiani. Il santo patrono dipende dalla sede, qui non è contato. */
export function festivi(anno: number): Map<Giorno, string> {
  let m = memoria.get(anno)
  if (!m) {
    m = new Map(FISSI.filter(([, , dal]) => !dal || anno >= dal).map(([g, nome]) => [`${anno}-${g}`, nome]))
    const p = pasqua(anno)
    m.set(p, 'Pasqua')
    m.set(piuGiorni(p, 1), 'Lunedì dell’Angelo')
    memoria.set(anno, m)
  }
  return m
}

export const nomeFestivo = (g: Giorno) => festivi(annoDi(g)).get(g)
export const eWeekend = (g: Giorno) => giornoSettimana(g) >= 5
export const eLavorativo = (g: Giorno) => !eWeekend(g) && !nomeFestivo(g)

export function giorniTra(inizio: Giorno, fine: Giorno): Giorno[] {
  const out: Giorno[] = []
  for (let g = inizio; g <= fine; g = piuGiorni(g, 1)) out.push(g)
  return out
}

export const giorniLavorativi = (inizio: Giorno, fine: Giorno) => giorniTra(inizio, fine).filter(eLavorativo)

export function prossimoLavorativo(dopo: Giorno): Giorno {
  let g = piuGiorni(dopo, 1)
  while (!eLavorativo(g)) g = piuGiorni(g, 1)
  return g
}
