import { annoDi, primoDelMeseDopo, type Giorno } from './calendario'
import { eApprovata, impegna, inizioDi, quantita, type Assenza, type Richiesta, type Tipo } from './richieste'

/** Maturazione del brief: il primo di ogni mese, 2,5 giorni di ferie e 7 ore di permesso. */
export const MATURAZIONE: Record<Tipo, number> = { ferie: 2.5, permesso: 7 * 60 }

/** Punto di partenza importato dal payroll: quanto restava a una certa data. */
export interface Apertura {
  /** Primo giorno coperto dal conto, sempre il 1° gennaio o la data di assunzione. */
  dal: Giorno
  /** Residuo portato in quella data, senza la maturazione del giorno stesso. */
  residuo: Record<Tipo, number>
}

export type TipoMovimento = 'maturazione' | 'assenza'

export interface Movimento {
  tipo: TipoMovimento
  data: Giorno
  quantita: number
  richiesta?: Richiesta
}

export interface MovimentoConSaldo extends Movimento {
  saldo: number
}

export interface Contesto {
  oggi: Giorno
  apertura: Apertura
  richieste: readonly Richiesta[]
}

/** Prima maturazione: il 1° del mese, dal giorno di apertura in poi. */
const primaMaturazione = (dal: Giorno) => (dal.endsWith('-01') ? dal : primoDelMeseDopo(dal))

function maturazioni(tipo: Tipo, dal: Giorno, al: Giorno): Movimento[] {
  const out: Movimento[] = []
  for (let g = primaMaturazione(dal); g <= al; g = primoDelMeseDopo(g))
    out.push({ tipo: 'maturazione', data: g, quantita: MATURAZIONE[tipo] })
  return out
}

/**
 * Quando un’assenza pesa sul saldo: il giorno in cui inizia.
 * Se è ancora in attesa e la data è passata, pesa da oggi in poi: non è ancora goduta.
 */
const dataDiPeso = (r: Richiesta, oggi: Giorno): Giorno => {
  const inizio = inizioDi(r.assenza)
  return !eApprovata(r.stato) && inizio <= oggi ? oggi : inizio
}

const goduta = (r: Richiesta, oggi: Giorno) => eApprovata(r.stato) && inizioDi(r.assenza) <= oggi

const ordine = (a: Movimento, b: Movimento) =>
  a.data < b.data ? -1 : a.data > b.data ? 1 : a.tipo === b.tipo ? 0 : a.tipo === 'maturazione' ? -1 : 1

/** Lo storico di prima dell’apertura si vede in S07, ma il conto non lo ripete: è già dentro il residuo. */
const giaNelResiduo = (r: Richiesta, { apertura }: Contesto) =>
  inizioDi(r.assenza) < apertura.dal && r.eventi.every((e) => e.quando < apertura.dal)

const diTipo = (c: Contesto, tipo: Tipo, esclusa?: string) =>
  c.richieste.filter((r) => r.assenza.tipo === tipo && r.id !== esclusa && impegna(r) && !giaNelResiduo(r, c))

/** Saldo di oggi: maturato meno goduto, come in busta paga. */
export function saldoOggi(c: Contesto, tipo: Tipo): number {
  const maturato = maturazioni(tipo, c.apertura.dal, c.oggi).reduce((t, m) => t + m.quantita, 0)
  const goduto = diTipo(c, tipo)
    .filter((r) => goduta(r, c.oggi))
    .reduce((t, r) => t + quantita(r.assenza), 0)
  return c.apertura.residuo[tipo] + maturato - goduto
}

/** Già pianificati: in attesa e approvati che non hanno ancora toccato il saldo di oggi. */
export const pianificati = (c: Contesto, tipo: Tipo, esclusa?: string) =>
  diTipo(c, tipo, esclusa)
    .filter((r) => !goduta(r, c.oggi))
    .reduce((t, r) => t + quantita(r.assenza), 0)

/** Movimenti futuri, in ordine di data, con il saldo a cui si arriva. */
export function movimentiFuturi(c: Contesto, tipo: Tipo, al: Giorno, esclusa?: string): MovimentoConSaldo[] {
  const lista: Movimento[] = [
    ...maturazioni(tipo, c.apertura.dal, al).filter((m) => m.data > c.oggi),
    ...diTipo(c, tipo, esclusa)
      .filter((r) => !goduta(r, c.oggi))
      .map((r): Movimento => ({
        tipo: 'assenza',
        data: dataDiPeso(r, c.oggi),
        quantita: -quantita(r.assenza),
        richiesta: r,
      })),
  ].sort(ordine)
  let saldo = saldoOggi(c, tipo)
  return lista.map((m) => ({ ...m, saldo: (saldo += m.quantita) }))
}

export interface Conto {
  chiesti: number
  /** Saldo che avrai il giorno in cui inizia l’assenza (EC 03). */
  allaData: number
  /** Saldo dopo l’assenza. Negativo se superi il saldo (EC 01). */
  restano: number
  /**
   * Una richiesta successiva che, con questa in più, finirebbe oltre il saldo.
   * Senza questo controllo il form direbbe «ne restano 2» su giorni già promessi.
   */
  scopre?: { richiesta: Richiesta; oltre: number }
}

export function conto(c: Contesto, assenza: Assenza, esclusa?: string): Conto {
  const tipo = assenza.tipo
  const data = inizioDi(assenza) <= c.oggi ? c.oggi : inizioDi(assenza)
  const ultima = diTipo(c, tipo, esclusa).reduce((m, r) => (inizioDi(r.assenza) > m ? inizioDi(r.assenza) : m), data)
  const movimenti = movimentiFuturi(c, tipo, ultima, esclusa)
  const prima = movimenti.filter((m) => m.data <= data)
  const allaData = prima.length ? prima[prima.length - 1].saldo : saldoOggi(c, tipo)
  const chiesti = quantita(assenza)
  const scoperta = movimenti.find(
    (m) => m.data > data && m.tipo === 'assenza' && m.saldo - chiesti < 0 && m.saldo >= 0,
  )
  return {
    chiesti,
    allaData,
    restano: allaData - chiesti,
    scopre:
      allaData - chiesti >= 0 && scoperta?.richiesta
        ? { richiesta: scoperta.richiesta, oltre: chiesti - scoperta.saldo }
        : undefined,
  }
}

export interface RigheSaldo {
  anno: number
  residuo: number
  maturati: number
  goduti: number
  oggi: number
}

/** «Come si calcola» di S08: residuo dell’anno prima, maturati, goduti, saldo di oggi. */
export function righeSaldo(c: Contesto, tipo: Tipo): RigheSaldo {
  const anno = annoDi(c.oggi)
  const capodanno = `${anno}-01-01`
  const nellAnno = maturazioni(tipo, c.apertura.dal, c.oggi).filter((m) => m.data >= capodanno)
  const goduti = diTipo(c, tipo)
    .filter((r) => goduta(r, c.oggi) && inizioDi(r.assenza) >= capodanno)
    .reduce((t, r) => t + quantita(r.assenza), 0)
  const maturati = nellAnno.reduce((t, m) => t + m.quantita, 0)
  const oggi = saldoOggi(c, tipo)
  return { anno, maturati, goduti, oggi, residuo: oggi - maturati + goduti }
}

/** Residuo dell’anno prima ancora da usare: si consuma per primo il più vecchio (EC 12). */
export function residuoDaUsare(c: Contesto): { giorni: number; anno: number; entro: Giorno } | null {
  const r = righeSaldo(c, 'ferie')
  const giorni = r.residuo - r.goduti
  // 18 mesi dalla fine dell’anno di maturazione: d.lgs. 66/2003, art. 10. Il contratto può allungarli.
  return giorni > 0 ? { giorni, anno: r.anno - 1, entro: `${r.anno + 1}-06-30` } : null
}

/** Quando un saldo negativo torna a zero o sopra (EC 02). */
export function tornaPositivo(c: Contesto, tipo: Tipo): Giorno | null {
  let limite = c.oggi
  for (let i = 0; i < 36; i++) limite = primoDelMeseDopo(limite)
  return movimentiFuturi(c, tipo, limite).find((m) => m.saldo >= 0)?.data ?? null
}

/** Elenco di S08: tutte le assenze pianificate e almeno le prossime due maturazioni. */
export function prossimiMovimenti(c: Contesto, tipo: Tipo): MovimentoConSaldo[] {
  const ultima = diTipo(c, tipo)
    .filter((r) => !goduta(r, c.oggi))
    .reduce((m, r) => (inizioDi(r.assenza) > m ? inizioDi(r.assenza) : m), c.oggi)
  const due = primoDelMeseDopo(primoDelMeseDopo(c.oggi))
  return movimentiFuturi(c, tipo, ultima > due ? ultima : due)
}
