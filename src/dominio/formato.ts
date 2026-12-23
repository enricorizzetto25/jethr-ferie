import { giorniTra, giornoSettimana, annoDi, type Giorno } from './calendario'
import { quantita, type Assenza, type Ferie, type Stato, type Tipo } from './richieste'
import type { Minuti } from './orario'

const MESI = [
  'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre',
]
const GIORNI = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']

const formatoNumero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 })

export const maiuscola = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** 12,5 e −1,5: virgola italiana e segno meno vero, non il trattino. */
export const numero = (n: number) => `${n < 0 ? '−' : ''}${formatoNumero.format(Math.abs(n))}`
export const conSegno = (n: number) => (n > 0 ? `+${numero(n)}` : numero(n))

export const giorni = (n: number) => `${numero(n)} ${Math.abs(n) === 1 ? 'giorno' : 'giorni'}`

export function ore(min: Minuti): string {
  const segno = min < 0 ? '−' : ''
  const h = Math.floor(Math.abs(min) / 60)
  const m = Math.abs(min) % 60
  if (m === 0) return `${segno}${h} h`
  return h === 0 ? `${segno}${m} min` : `${segno}${h} h ${m} min`
}

export const quanto = (tipo: Tipo, n: number) => (tipo === 'ferie' ? giorni(n) : ore(n))
export const quantoConSegno = (tipo: Tipo, n: number) => (n > 0 ? `+${quanto(tipo, n)}` : quanto(tipo, n))

export const orario = (t: Minuti) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`

const parti = (g: Giorno) => ({ d: Number(g.slice(8, 10)), m: MESI[Number(g.slice(5, 7)) - 1], a: g.slice(0, 4) })

/** 1° febbraio, 15 febbraio */
export function data(g: Giorno, anno = false): string {
  const { d, m, a } = parti(g)
  return `${d === 1 ? '1°' : d} ${m}${anno ? ` ${a}` : ''}`
}
export const nomeGiorno = (g: Giorno) => GIORNI[giornoSettimana(g)]
export const giornoCorto = (g: Giorno) => maiuscola(nomeGiorno(g).slice(0, 3))
export const dataConGiorno = (g: Giorno, anno = false) => `${nomeGiorno(g)} ${data(g, anno)}`
/** lun 15 febbraio, per le righe strette */
export const dataCorta = (g: Giorno) => `${nomeGiorno(g).slice(0, 3)} ${data(g)}`
export const mese = (g: Giorno) => maiuscola(`${parti(g).m} ${parti(g).a}`)

/** 28-31 dicembre; 30 dicembre - 5 gennaio; con anno: 15-19 febbraio 2027 */
export function periodo(inizio: Giorno, fine: Giorno, anno = false): string {
  if (inizio === fine) return data(inizio, anno)
  const i = parti(inizio)
  const f = parti(fine)
  if (i.a !== f.a && anno) return `${data(inizio, true)} - ${data(fine, true)}`
  if (i.m !== f.m || i.a !== f.a) return `${data(inizio)} - ${data(fine, anno)}`
  return `${i.d}-${f.d} ${i.m}${anno ? ` ${i.a}` : ''}`
}

/** L’italiano vuole «all’8 gennaio» e «all’11 marzo», ma «al 15 febbraio». */
const vocale = (g: Giorno) => [8, 11].includes(parti(g).d)
export const al = (g: Giorno) => (vocale(g) ? 'all’' : 'al ')
export const dal = (g: Giorno) => (vocale(g) ? 'dall’' : 'dal ')
export const del = (g: Giorno) => (vocale(g) ? 'dell’' : 'del ')
export const il = (g: Giorno) => (vocale(g) ? 'l’' : 'il ')

/** dal 28 al 31 dicembre; il 23 dicembre */
export function dalAl(inizio: Giorno, fine: Giorno): string {
  if (inizio === fine) return `${il(inizio)}${data(inizio)}`
  const stessoMese = inizio.slice(0, 7) === fine.slice(0, 7)
  return `${dal(inizio)}${stessoMese ? parti(inizio).d : data(inizio)} ${al(fine)}${data(fine)}`
}

export const nomeTipo = (t: Tipo) => (t === 'ferie' ? 'Ferie' : 'Permesso')

export const periodoDi = (a: Assenza, anno = false) =>
  a.tipo === 'ferie' ? periodo(a.inizio, a.fine, anno) : data(a.giorno, anno)

export const titolo = (a: Assenza) => `${nomeTipo(a.tipo)}, ${periodoDi(a)}`

/** Riga breve degli elenchi: 4 giorni; 9:00-11:00, 2 h */
export function riga(a: Assenza): string {
  if (a.tipo === 'permesso') return `${orario(a.da)}-${orario(a.a)}, ${ore(quantita(a))}`
  return quantita(a) === 0.5 ? 'Mezza giornata' : giorni(quantita(a))
}

/** 4,5 giorni, venerdì solo la mattina */
export function dettaglio(a: Assenza): string {
  if (a.tipo === 'permesso') return riga(a)
  const pezzi = partiDi(a)
  return pezzi ? `${riga(a)}, ${pezzi}` : riga(a)
}

const solo = { mattina: 'solo la mattina', pomeriggio: 'solo il pomeriggio' } as const

function partiDi(f: Ferie): string {
  if (f.inizio === f.fine) return f.primo === 'intera' ? '' : solo[f.primo]
  const out: string[] = []
  if (f.primo !== 'intera') out.push(`${nomeGiorno(f.inizio)} ${solo[f.primo]}`)
  if (f.ultimo !== 'intera') out.push(`${nomeGiorno(f.fine)} ${solo[f.ultimo]}`)
  return out.join(' e ')
}

export const momento = (iso: string) => `${data(iso.slice(0, 10))}, ${orario(minutiDi(iso))}`
export const minutiDi = (iso: string): Minuti => Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16))

export const nomeStato: Record<Stato, string> = {
  bozza: 'Bozza',
  'in-attesa': 'In attesa',
  approvata: 'Approvata',
  respinta: 'Respinta',
  'annullamento-richiesto': 'Annullamento richiesto',
  annullata: 'Annullata',
}
/** Etichetta intera del brief, in S05 e S06. */
export const nomeStatoEsteso = (s: Stato) => (s === 'in-attesa' ? 'In attesa di approvazione' : nomeStato[s])

/** «Restano 16,5 giorni», «Resta 1 h»; sotto zero il segno dice già tutto. */
export const quantoResta = (tipo: Tipo, n: number) =>
  n < 0 ? quanto(tipo, n) : `${n === (tipo === 'ferie' ? 1 : 60) ? 'Resta' : 'Restano'} ${quanto(tipo, n)}`

export const restano = (n: number) => (n === 1 ? 'ne resta 1' : `ne restano ${numero(n)}`)

export { annoDi, giorniTra }
