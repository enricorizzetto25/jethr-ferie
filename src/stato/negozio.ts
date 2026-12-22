import { useSyncExternalStore } from 'react'
import { SCENARI, type IdScenario } from '../dati/scenari'
import { primoDelMeseDopo, prossimoLavorativo, type Giorno } from '../dominio/calendario'
import { giornoPieno } from '../dominio/orario'
import {
  applica,
  occupateIl,
  puo,
  type Assenza,
  type Azione,
  type Parte,
  type Richiesta,
  type Tipo,
} from '../dominio/richieste'
import type { Apertura, Contesto } from '../dominio/saldi'
import { dopo, giornoDi, giornoDopo, istante } from './tempo'

/**
 * Stato del prototipo, tenuto nel browser. Fa da server e da telefono:
 * «richieste» è la verità del server, l’istantanea è quello che il telefono ricorda senza rete.
 * La cornice (Simula HR) e il telefono nell’iframe hanno una copia ciascuno, tenuta uguale con i messaggi:
 * così funziona anche aprendo il file dal disco, dove due pagine non possono leggersi a vicenda.
 */

export type Rete = 'buona' | 'lenta' | 'errore' | 'assente'
export type Notifiche = 'da-chiedere' | 'attive' | 'rimandate' | 'negate'
export type Testo = 100 | 130 | 200
/** Tre prove per la scelta dell’ora, da confrontare: resta quella che vince. */
export type Selettore = 'sistema' | 'ruote' | 'elenco'

interface ComuneModulo {
  nota: string
  /** Richiesta in attesa che questa sostituisce (EC 15). */
  modifica?: string
  /** Bozza da cui si riparte (EC 18). */
  bozza?: string
  /** Vero appena il dipendente sceglie qualcosa: solo allora vale la pena di offrire «Riprendi» (EC 23). */
  toccato: boolean
}
export interface ModuloFerie extends ComuneModulo {
  tipo: 'ferie'
  inizio?: Giorno
  fine?: Giorno
  primo: Parte
  ultimo: Parte
}
export interface ModuloPermesso extends ComuneModulo {
  tipo: 'permesso'
  giorno: Giorno
  da?: number
  a?: number
}
export type Modulo = ModuloFerie | ModuloPermesso

export interface Avviso {
  richiesta: string
  esito: 'approvata' | 'respinta' | 'annullata' | 'annullamento-negato'
}

export interface Stato {
  versione: number
  scenario: IdScenario
  adesso: string
  apertura: Apertura
  richieste: Richiesta[]
  bozze: Richiesta[]
  istantanea: Richiesta[] | null
  aggiornato: string
  rete: Rete
  /** Dati in arrivo: mostra lo scheletro in Assenze. */
  caricamento: boolean
  notifiche: Notifiche
  avviso: Avviso | null
  permessiAttivi: boolean
  testo: Testo
  selettore: Selettore
  modulo: Modulo | null
  /** Il server accetta una sola richiesta anche se l’invio parte due volte (EC 17). */
  invio: boolean
  /** Schermata da aprire, chiesta dalla cornice. */
  destinazione: string | null
  /** Cambia a ogni ripartenza, così le schermate ripartono da zero. */
  giro: number
  prossimoId: number
}

const VERSIONE = 4
const CHIAVE = 'jethr-ferie'

export function iniziale(scenario: IdScenario = 'predefinito'): Stato {
  const s = SCENARI[scenario]
  return {
    versione: VERSIONE,
    scenario,
    adesso: s.adesso,
    apertura: s.apertura,
    richieste: s.richieste,
    bozze: [],
    istantanea: null,
    aggiornato: s.adesso,
    rete: 'buona',
    caricamento: false,
    notifiche: 'da-chiedere',
    avviso: null,
    permessiAttivi: true,
    testo: 100,
    selettore: 'elenco',
    modulo: null,
    invio: false,
    destinazione: null,
    giro: 0,
    prossimoId: 1,
  }
}

type Messaggio = { negozio: 'cambia'; parte: Partial<Stato> } | { negozio: 'chiede' }

/** Dal telefono la cornice, dalla cornice il telefono. Nessuna delle due se l’app è a tutto schermo. */
const altraPagina = (): Window | null => (window.parent !== window ? window.parent : (window.frames[0] ?? null))
const manda = (m: Messaggio) => altraPagina()?.postMessage(m, location.protocol === 'file:' ? '*' : location.origin)

class Negozio {
  stato: Stato
  private ascoltatori = new Set<() => void>()

  constructor() {
    this.stato = leggi() ?? iniziale()
    window.addEventListener('message', (e: MessageEvent<Messaggio>) => {
      if (!e.source || e.source !== altraPagina()) return
      if (e.data?.negozio === 'cambia') this.applica(e.data.parte)
      else if (e.data?.negozio === 'chiede') manda({ negozio: 'cambia', parte: this.stato })
    })
    // Il telefono si apre dopo la cornice: parte da quello che la cornice sa già.
    if (window.parent !== window) manda({ negozio: 'chiede' })
  }
  ascolta = (f: () => void) => {
    this.ascoltatori.add(f)
    return () => void this.ascoltatori.delete(f)
  }
  leggi = () => this.stato
  cambia(parte: Partial<Stato>) {
    this.applica(parte)
    manda({ negozio: 'cambia', parte })
  }
  private applica(parte: Partial<Stato>) {
    this.stato = { ...this.stato, ...parte }
    try {
      localStorage.setItem(CHIAVE, JSON.stringify(this.stato))
    } catch {
      // Navigazione privata o spazio pieno: il prototipo funziona lo stesso, senza memoria.
    }
    for (const f of [...this.ascoltatori]) f()
  }
}

function leggi(): Stato | null {
  try {
    const s = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null') as Stato | null
    // Un caricamento interrotto a metà non deve restare per sempre.
    return s?.versione === VERSIONE ? { ...s, caricamento: false, invio: false, destinazione: null } : null
  } catch {
    return null
  }
}

export const negozio = new Negozio()
export const useStato = () => useSyncExternalStore(negozio.ascolta, negozio.leggi)

/* Letture */

export const senzaRete = (s: Stato) => s.rete === 'assente'

/** Quello che il telefono conosce: senza rete, l’ultima copia. Le bozze stanno solo qui. */
export const richiesteTelefono = (s: Stato): Richiesta[] => [...s.bozze, ...(s.istantanea ?? s.richieste)]

export const contestoTelefono = (s: Stato): Contesto => ({
  oggi: giornoDi(s.adesso),
  apertura: s.apertura,
  richieste: richiesteTelefono(s),
})
export const contestoHR = (s: Stato): Contesto => ({
  oggi: giornoDi(s.adesso),
  apertura: s.apertura,
  richieste: s.richieste,
})

/* Azioni del dipendente */

/** Il permesso parte dal primo giorno lavorativo libero: quasi sempre è quello giusto o è vicino. */
function primoGiornoLibero(s: Stato): Giorno {
  let g = prossimoLavorativo(giornoDi(s.adesso))
  while (giornoPieno(occupateIl(g, richiesteTelefono(s)))) g = prossimoLavorativo(g)
  return g
}

export const moduloVuoto = (tipo: Tipo): Modulo =>
  tipo === 'ferie'
    ? { tipo, primo: 'intera', ultimo: 'intera', nota: '', toccato: false }
    : { tipo, giorno: primoGiornoLibero(negozio.stato), nota: '', toccato: false }

export const moduloDa = (r: Richiesta, come: 'modifica' | 'bozza' | 'copia'): Modulo => ({
  ...(r.assenza.tipo === 'ferie' ? { ...r.assenza } : { ...r.assenza }),
  nota: r.nota ?? '',
  toccato: come !== 'modifica',
  ...(come === 'modifica' ? { modifica: r.id } : come === 'bozza' ? { bozza: r.id } : {}),
})

export function assenzaDi(m: Modulo): Assenza | null {
  if (m.tipo === 'ferie')
    return m.inizio && m.fine
      ? { tipo: 'ferie', inizio: m.inizio, fine: m.fine, primo: m.primo, ultimo: m.inizio === m.fine ? 'intera' : m.ultimo }
      : null
  return m.da !== undefined && m.a !== undefined ? { tipo: 'permesso', giorno: m.giorno, da: m.da, a: m.a } : null
}

export const apriModulo = (modulo: Modulo | null) => negozio.cambia({ modulo })

export function cambiaModulo(parte: Partial<ModuloFerie> | Partial<ModuloPermesso>) {
  const { modulo, bozze } = negozio.stato
  if (!modulo) return
  const nuovo = { ...modulo, toccato: true, ...parte } as Modulo
  const assenza = assenzaDi(nuovo)
  negozio.cambia({
    modulo: nuovo,
    // La bozza segue quello che si vede nel form.
    bozze: bozze.map((b) => (b.id === nuovo.bozza && assenza ? { ...b, assenza, nota: nuovo.nota } : b)),
  })
}

export type EsitoInvio = { esito: 'inviata'; id: string } | { esito: 'bozza' } | { esito: 'ignorata' }

const attendi = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

export async function invia(): Promise<EsitoInvio> {
  const { modulo, invio } = negozio.stato
  const assenza = modulo && assenzaDi(modulo)
  if (!modulo || !assenza || invio) return { esito: 'ignorata' }
  if (senzaRete(negozio.stato)) {
    salvaBozza(modulo, assenza)
    return { esito: 'bozza' }
  }
  negozio.cambia({ invio: true })
  await attendi(negozio.stato.rete === 'lenta' ? 3000 : 900)
  // Lo scenario è ripartito mentre si inviava.
  if (!negozio.stato.invio) return { esito: 'ignorata' }
  negozio.cambia({ invio: false })
  const s = negozio.stato
  // La rete può cadere durante l’invio: niente si perde.
  if (senzaRete(s)) {
    salvaBozza(modulo, assenza)
    return { esito: 'bozza' }
  }
  const id = `r-${s.prossimoId}`
  const nuova: Richiesta = {
    id,
    assenza,
    stato: 'in-attesa',
    nota: modulo.nota.trim() || undefined,
    eventi: [{ tipo: 'inviata', quando: s.adesso }],
  }
  negozio.cambia({
    richieste: [
      ...s.richieste.map((r) => (r.id === modulo.modifica ? applica(r, { chi: 'dipendente', fa: 'annulla' }, s.adesso) : r)),
      nuova,
    ],
    bozze: s.bozze.filter((b) => b.id !== modulo.bozza),
    prossimoId: s.prossimoId + 1,
  })
  return { esito: 'inviata', id }
}

function salvaBozza(modulo: Modulo, assenza: Assenza) {
  const s = negozio.stato
  const id = modulo.bozza ?? `b-${s.prossimoId}`
  const bozza: Richiesta = { id, assenza, stato: 'bozza', nota: modulo.nota.trim() || undefined, eventi: [] }
  negozio.cambia({
    bozze: [...s.bozze.filter((b) => b.id !== id), bozza],
    modulo: { ...modulo, bozza: id },
    prossimoId: s.prossimoId + (modulo.bozza ? 0 : 1),
  })
}

export const eliminaBozza = (id: string) =>
  negozio.cambia({ bozze: negozio.stato.bozze.filter((b) => b.id !== id), modulo: null })

const sostituisci = (id: string, azione: Azione, quando: string) =>
  negozio.stato.richieste.map((r) => (r.id === id ? applica(r, azione, quando) : r))

export const annulla = (id: string) =>
  negozio.cambia({ richieste: sostituisci(id, { chi: 'dipendente', fa: 'annulla' }, negozio.stato.adesso) })
export const chiediAnnullamento = (id: string) =>
  negozio.cambia({ richieste: sostituisci(id, { chi: 'dipendente', fa: 'chiedi-annullamento' }, negozio.stato.adesso) })

export const impostaNotifiche = (notifiche: Notifiche) => negozio.cambia({ notifiche })
export const chiudiAvviso = () => negozio.cambia({ avviso: null })

/** Prima apertura e «Riprova». Con la rete lenta lo scheletro resta visibile. */
let tentativo = 0
export async function aggiorna() {
  if (senzaRete(negozio.stato)) return
  const mio = ++tentativo
  negozio.cambia({ caricamento: true })
  await attendi(negozio.stato.rete === 'lenta' ? 4000 : 600)
  if (mio !== tentativo) return
  const ok = negozio.stato.rete !== 'errore'
  negozio.cambia({ caricamento: false, ...(ok ? { aggiornato: negozio.stato.adesso } : {}) })
}

/* Azioni della cornice: l’HR, la rete, il tempo */

const ESITI: Partial<Record<Azione['fa'], Avviso['esito']>> = {
  approva: 'approvata',
  respingi: 'respinta',
  'conferma-annullamento': 'annullata',
  'nega-annullamento': 'annullamento-negato',
}

export function azioneHR(id: string, azione: Extract<Azione, { chi: 'hr' }>) {
  const s = negozio.stato
  const r = s.richieste.find((x) => x.id === id)
  if (!r || !puo(r, azione.fa)) return
  if (azione.fa === 'respingi' && !azione.motivo.trim()) return
  let quando = s.adesso
  let richieste = s.richieste
  // Chi decide ha per forza aperto la richiesta.
  if (azione.fa !== 'vede' && r.stato === 'in-attesa' && !r.eventi.some((e) => e.tipo === 'vista')) {
    quando = dopo(quando, 84)
    richieste = sostituisci(id, { chi: 'hr', fa: 'vede' }, quando)
  }
  quando = dopo(quando, azione.fa === 'vede' ? 84 : 37)
  const esito = ESITI[azione.fa]
  negozio.cambia({
    adesso: quando,
    richieste: richieste.map((x) => (x.id === id ? applica(x, azione, quando) : x)),
    aggiornato: senzaRete(s) ? s.aggiornato : quando,
    avviso: esito && s.notifiche === 'attive' && !senzaRete(s) ? { richiesta: id, esito } : s.avviso,
  })
}

export function cambiaRete(rete: Rete) {
  const s = negozio.stato
  if (rete === s.rete) return
  tentativo++
  const stacca = rete === 'assente'
  negozio.cambia({
    rete,
    caricamento: false,
    istantanea: stacca ? s.richieste : null,
    aggiornato: stacca || rete === 'errore' ? s.aggiornato : s.adesso,
  })
  if (rete === 'lenta' || rete === 'errore') void aggiorna()
}

const sposta = (adesso: string) =>
  negozio.cambia({ adesso, avviso: null, ...(negozio.stato.rete === 'buona' ? { aggiornato: adesso } : {}) })
export const avantiUnGiorno = () => sposta(giornoDopo(negozio.stato.adesso))
export const avantiUnMese = () => sposta(istante(primoDelMeseDopo(giornoDi(negozio.stato.adesso)), 9 * 60 + 5))

export const impostaTesto = (testo: Testo) => negozio.cambia({ testo })
/** Cambia prova e apre un permesso vuoto, così si confrontano partendo dallo stesso punto. */
export const provaSelettore = (selettore: Selettore) =>
  riparti('predefinito', {
    selettore,
    destinazione: '/richiesta/permesso',
    modulo: { tipo: 'permesso', giorno: '2027-01-14', nota: '', toccato: false },
  })
export const impostaPermessi = (permessiAttivi: boolean) => negozio.cambia({ permessiAttivi })

/** Riparte da uno scenario. Il testo ingrandito e il selettore restano: li ha scelti chi guarda. */
export function riparti(scenario: IdScenario = 'predefinito', extra: Partial<Stato> = {}) {
  tentativo++
  const { testo, selettore, giro } = negozio.stato
  const nuovo = { ...iniziale(scenario), testo, selettore, giro: giro + 1, destinazione: '/assenze', ...extra }
  negozio.cambia({ ...nuovo, istantanea: senzaRete(nuovo) ? nuovo.richieste : null })
}
