import { SCENARI } from '../dati/scenari'
import { applica, type Richiesta } from '../dominio/richieste'
import { riparti, type IdPasso, type Stato } from '../stato/negozio'
import { ferie } from './casi'

/** Un passo del racconto: cosa fare sul telefono e la scelta di progetto da spiegare in quel momento. */
export interface Passo {
  id: IdPasso
  titolo: string
  telefono: string
  scelta?: string
  dove: string
  stato?: Partial<Stato>
}

const INVIATA = '2026-12-22T09:41'
const inviata = (id: string, assenza: Richiesta['assenza']): Richiesta => ({
  id,
  assenza,
  stato: 'in-attesa',
  eventi: [{ tipo: 'inviata', quando: INVIATA }],
})

/** Le due richieste che Giulia manda durante il racconto. */
const febbraio = inviata('r-1', { tipo: 'ferie', inizio: '2027-02-15', fine: '2027-02-19', primo: 'intera', ultimo: 'mattina' })
const gennaio = inviata('r-2', { tipo: 'permesso', giorno: '2027-01-14', da: 14 * 60, a: 18 * 60 })

const RISPOSTA = '2026-12-22T11:42'
const approvata = applica(applica(febbraio, { chi: 'hr', fa: 'vede' }, '2026-12-22T11:05'), { chi: 'hr', fa: 'approva' }, RISPOSTA)

const conQueste = (...nuove: Richiesta[]): Partial<Stato> => ({
  richieste: [...SCENARI.predefinito.richieste, ...nuove],
  prossimoId: nuove.length + 1,
})

/**
 * Ogni passo prepara il telefono come se i precedenti fossero già stati fatti:
 * chi presenta può saltarne uno, tornare indietro o rimediare a un errore senza ricominciare.
 */
export const PASSI: Passo[] = [
  {
    id: 'saldo',
    titolo: 'Quanto mi resta',
    telefono: 'Assenze, poi tocca il saldo delle ferie.',
    scelta: 'Il saldo di oggi è il primo dato che si legge. Il dettaglio mostra come cambierà con le ferie già chieste e i giorni che maturano.',
    dove: '/assenze',
  },
  {
    id: 'ferie',
    titolo: 'Chiedere le ferie',
    telefono: 'Nuova richiesta, Ferie. Dal 15 al 19 febbraio, il venerdì solo la mattina.',
    scelta: 'Il conto usa il saldo che Giulia avrà il 15 febbraio, 17,5 giorni. Resta visibile sopra Invia richiesta, quindi non serve una schermata di riepilogo.',
    dove: '/assenze',
  },
  {
    id: 'permesso',
    titolo: 'Chiedere un permesso',
    telefono: 'Nuova richiesta, Permesso. Giovedì 14 gennaio, dalle 14:00 alle 18:00.',
    scelta: 'Un orario ogni mezz’ora, in un drawer. La pausa pranzo è esclusa dal conto.',
    dove: '/assenze',
    stato: conQueste(febbraio),
  },
  {
    id: 'oltre-il-saldo',
    titolo: 'Chiedere più giorni del saldo',
    telefono: 'Il form è già compilato, dal 1° al 25 febbraio. Leggi il riepilogo e invia.',
    scelta: 'L’app avvisa e lascia inviare: le ferie in anticipo le concede l’azienda. In Simula HR si legge lo stesso conto.',
    dove: '/richiesta/ferie',
    stato: ferie('2027-02-01', '2027-02-25'),
  },
  {
    id: 'risposta',
    titolo: 'La risposta dell’HR',
    telefono: 'In Simula HR respingi o approva le ferie di febbraio, poi tocca la notifica.',
    scelta: 'Per respingere serve un motivo. Giulia lo legge nella richiesta e da lì può chiedere altre date.',
    dove: '/assenze',
    // Le ferie per ultime: in Simula HR sono la prima richiesta da decidere.
    stato: { ...conQueste(gennaio, febbraio), notifiche: 'attive' },
  },
  {
    id: 'cambio-idea',
    titolo: 'Cambiare idea',
    telefono: 'Apri il permesso dell’8 gennaio e annullalo. Poi fai lo stesso con le ferie del 28-31 dicembre.',
    scelta: 'Una richiesta in attesa si annulla subito. Una approvata resta valida finché l’HR non conferma l’annullamento.',
    dove: '/assenze',
    stato: { ...conQueste(approvata, gennaio), notifiche: 'attive', adesso: RISPOSTA, aggiornato: RISPOSTA },
  },
  {
    id: 'storico',
    titolo: 'Ritrovare una richiesta',
    telefono: 'Storico, filtra per anno o per stato.',
    scelta: 'Tutte le richieste dall’assunzione, divise per mese. Quelle in corso si trovano anche in Assenze.',
    dove: '/storico',
    stato: { ...conQueste(approvata, gennaio), notifiche: 'attive', adesso: RISPOSTA, aggiornato: RISPOSTA },
  },
  {
    id: 'casi-limite',
    titolo: 'Casi limite',
    telefono: 'Scegli un caso: il telefono si apre già lì. I codici sono quelli del file Figma, pagina 05.',
    dove: '/assenze',
  },
]

export function apriPasso(p: Passo) {
  riparti('predefinito', { destinazione: p.dove, ...p.stato, passo: p.id })
}
