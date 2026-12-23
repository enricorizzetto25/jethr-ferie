import { primoDelMeseDopo, type Giorno } from './calendario'
import { al, dalAl, data, del, maiuscola, nomeTipo, numero, orario, ore, periodoDi, quanto, restano } from './formato'
import { comune, PAUSA } from './orario'
import { conflitti, fineDi, inizioDi, type Assenza, type Conflitto, type Richiesta, type Tipo } from './richieste'
import { conto, MATURAZIONE, giaChiesti, movimentiFuturi, saldoOggi, type Contesto } from './saldi'

export type Tono = 'vuoto' | 'conto' | 'info' | 'warning' | 'danger'

export interface Esito {
  tono: Tono
  titolo: string
  testo: string
  /** Falso quando la richiesta non si può mandare così com’è. */
  inviabile: boolean
  giorniInConflitto: Giorno[]
}

interface Dati {
  assenza: Assenza | null
  tipo: Assenza['tipo']
  c: Contesto
  richieste: readonly Richiesta[]
  esclusa?: string
  senzaRete: boolean
  inBozza: boolean
  aMeta?: boolean
}

const lavorativi = (n: number) => (n === 0.5 ? 'Mezza giornata' : `${numero(n)} ${n === 1 ? 'giorno lavorativo' : 'giorni lavorativi'}`)

function testoConflitto(nuova: Assenza, [{ richiesta: r }, ...altre]: Conflitto[], provaMeta: (p: 'mattina' | 'pomeriggio') => boolean): string {
  if (altre.length) return 'In questo periodo hai già altre richieste. Scegli date che non le includono.'
  const a = r.assenza
  const stato = r.stato === 'in-attesa' ? 'in attesa' : a.tipo === 'ferie' ? 'approvate' : 'approvato'
  if (a.tipo === 'ferie') return `${maiuscola(dalAl(a.inizio, a.fine))} hai ferie ${stato}. Scegli date che non le includono.`
  const giorno = maiuscola(dalAl(a.giorno, a.giorno))
  const parte = inizioDi(nuova) === fineDi(nuova) ? (['pomeriggio', 'mattina'] as const).find(provaMeta) : undefined
  const consiglio = parte ? `Puoi chiedere solo ${parte === 'mattina' ? 'la mattina' : 'il pomeriggio'}.` : 'Scegli date che non lo includono.'
  return `${giorno} hai un permesso ${stato}, ${orario(a.da)}-${orario(a.a)}. ${consiglio}`
}

/** Tutto quello che serve sapere prima di inviare, in due righe. È la regola EC 01, 03, 07, 18, 19. */
export function valuta({ assenza: a, tipo, c, richieste, esclusa, senzaRete, inBozza, aMeta }: Dati): Esito {
  const ferie = tipo === 'ferie'
  const esito = (tono: Tono, titolo: string, testo: string, inviabile = true, giorniInConflitto: Giorno[] = []): Esito => ({
    tono, titolo, testo, inviabile, giorniInConflitto,
  })
  if (!a)
    return ferie
      ? esito('vuoto', 'Scegli il primo e l’ultimo giorno', 'Weekend, festivi e giorni già richiesti non si possono scegliere.', false)
      : esito('vuoto', 'Scegli l’orario', 'Contiamo solo le ore lavorative: la pausa non si scala dal saldo.', false)

  const incroci = conflitti(a, richieste, esclusa)
  if (incroci.length) {
    const provaMeta = (parte: 'mattina' | 'pomeriggio') =>
      a.tipo === 'ferie' && !conflitti({ ...a, primo: parte }, richieste, esclusa).length
    return esito('danger', 'Date già richieste', testoConflitto(a, incroci, provaMeta), false, incroci.flatMap((x) => x.giorni))
  }

  const k = conto(c, a, esclusa)
  const inizio = inizioDi(a)
  const chiesti = ferie ? lavorativi(k.chiesti) : `${ore(k.chiesti)} di permesso`
  const allaData = `${maiuscola(al(inizio <= c.oggi ? c.oggi : inizio))}${data(inizio <= c.oggi ? c.oggi : inizio)} avrai ${quanto(tipo, k.allaData)}.`
  const titolo = `${chiesti}, ${ferie ? restano(k.restano) : `restano ${ore(k.restano)}`}`

  if (senzaRete && inBozza) return esito('info', 'Sei offline, la richiesta è in bozza', `${titolo}. Inviala quando torni online.`, false)
  if (k.restano < 0)
    return esito(
      'warning',
      `${chiesti}, ${ferie ? numero(-k.restano) : ore(-k.restano)} oltre il saldo`,
      `${allaData} Puoi ${ferie ? 'chiederli' : 'chiederle'} in anticipo: decide l’HR.`,
    )
  if (k.scopre) {
    const s = k.scopre.richiesta.assenza
    const altra = `${s.tipo === 'ferie' ? 'le' : 'il'} ${nominata(s).toLowerCase()}`
    return esito('warning', titolo, `Così per ${altra} andresti oltre il saldo di ${quanto(tipo, k.scopre.oltre)}.`)
  }
  if (inizio < c.oggi) return esito('warning', titolo, 'Data passata: aggiungi una nota per l’HR.')

  const altro = [
    a.tipo === 'permesso' && comune({ da: a.da, a: a.a }, PAUSA) > 0 ? 'Pausa esclusa.' : '',
    allaData,
    aMeta ? 'Per più giorni tocca l’ultimo.' : '',
  ].filter(Boolean)
  return esito('conto', titolo, altro.join(' '))
}

/** «Ferie del 15-19 febbraio», «Permesso dell’8 gennaio»: per le frasi che nominano una richiesta. */
export const nominata = (a: Assenza) => `${nomeTipo(a.tipo)} ${del(inizioDi(a))}${periodoDi(a)}`

/**
 * Sotto il saldo c’è una cosa sola: quanto è già chiesto oppure, a zero, quando arriva altro.
 * «di cui» dice che il numero sopra li comprende. Non vale oltre il saldo: lì si usano giorni che devono ancora maturare.
 */
export function notaSaldo(c: Contesto, tipo: Tipo): string {
  const n = giaChiesti(c, tipo)
  const saldo = saldoOggi(c, tipo)
  if (n > 0) {
    const uno = tipo === 'ferie' ? n === 1 : n === 60
    const parola = tipo === 'ferie' ? (uno ? 'chiesto' : 'chiesti') : uno ? 'chiesta' : 'chieste'
    return `${n <= saldo ? 'di cui ' : ''}${tipo === 'ferie' ? numero(n) : ore(n)} già ${parola}`
  }
  if (saldo > 0) return tipo === 'ferie' ? 'Nessun giorno già chiesto' : 'Nessuna ora già chiesta'
  const prossima = movimentiFuturi(c, tipo, primoDelMeseDopo(c.oggi)).find((m) => m.tipo === 'maturazione')
  return prossima ? `+${tipo === 'ferie' ? numero(MATURAZIONE.ferie) : ore(MATURAZIONE.permesso)} il ${data(prossima.data)}` : ''
}
