import type { IdScenario } from '../dati/scenari'
import { riparti, type Modulo, type ModuloFerie, type ModuloPermesso, type Stato } from '../stato/negozio'

/** Scorciatoie agli edge case. Codici, decisioni e soluzioni sono quelli dell’indice in Figma, pagina 05. */
export interface Caso {
  codice: string
  nome: string
  decisione: 'Risolto' | 'Semplificato'
  soluzione: string
  scenario?: IdScenario
  dove: string
  stato?: Partial<Stato>
}

export const ferie = (inizio: string, fine: string, altro: Partial<ModuloFerie> = {}): { modulo: Modulo } => ({
  modulo: { tipo: 'ferie', inizio, fine, primo: 'intera', ultimo: 'intera', nota: '', toccato: true, ...altro },
})
const permesso = (giorno: string, da: number, a: number, altro: Partial<ModuloPermesso> = {}): { modulo: Modulo } => ({
  modulo: { tipo: 'permesso', giorno, da: da * 60, a: a * 60, nota: '', toccato: true, ...altro },
})
const FERIE = '/richiesta/ferie'
const PERMESSO = '/richiesta/permesso'

export const CASI: { gruppo: string; casi: Caso[] }[] = [
  {
    gruppo: 'Saldo',
    casi: [
      { codice: '01', nome: 'Più giorni di quelli che hai', decisione: 'Risolto', soluzione: 'Avviso con i giorni che mancano, decide l’HR.', dove: FERIE, stato: ferie('2027-02-01', '2027-02-25') },
      { codice: '02', nome: 'Saldo sotto zero', decisione: 'Semplificato', soluzione: 'Segno meno e data in cui torna in positivo.', scenario: 'negativo', dove: '/saldo/ferie' },
      { codice: '03', nome: 'Saldo alla data, non di oggi', decisione: 'Risolto', soluzione: 'Il conto usa il saldo alla data dell’assenza.', dove: FERIE, stato: ferie('2027-02-15', '2027-02-19', { ultimo: 'mattina' }) },
      { codice: '12', nome: 'Giorni dell’anno prima in scadenza', decisione: 'Semplificato', soluzione: 'Saldo unico in Assenze, scadenza nel dettaglio.', scenario: 'residuo', dove: '/saldo/ferie' },
      { codice: '20', nome: 'Primo mese, saldo a zero', decisione: 'Risolto', soluzione: 'Al posto del saldo, la data della prima maturazione.', scenario: 'primo-accesso', dove: '/assenze' },
      { codice: '25', nome: 'Giorni già promessi a ferie più avanti', decisione: 'Risolto', soluzione: 'Il riepilogo avvisa che le ferie già chieste più avanti restano scoperte.', scenario: 'residuo', dove: FERIE, stato: ferie('2027-01-18', '2027-02-04') },
    ],
  },
  {
    gruppo: 'Date e orari',
    casi: [
      { codice: '04', nome: 'Mezza giornata', decisione: 'Risolto', soluzione: 'Solo sul primo e sull’ultimo giorno.', dove: FERIE, stato: ferie('2027-01-15', '2027-01-15', { primo: 'pomeriggio' }) },
      { codice: '05', nome: 'Weekend e Pasquetta in mezzo', decisione: 'Risolto', soluzione: 'Visibili nel calendario, non contati.', dove: FERIE, stato: ferie('2027-03-25', '2027-03-30') },
      { codice: '07', nome: 'Date già richieste', decisione: 'Risolto', soluzione: 'Giorni non selezionabili. Se l’intervallo li attraversa, l’errore dice quali.', dove: FERIE, stato: ferie('2026-12-23', '2027-01-04') },
      { codice: '08', nome: 'Permesso a cavallo della pausa', decisione: 'Semplificato', soluzione: 'Si contano solo le ore di lavoro.', dove: PERMESSO, stato: permesso('2027-01-14', 11, 15) },
      { codice: '10', nome: 'Permesso di una giornata intera', decisione: 'Risolto', soluzione: 'Suggerisce le ferie, l’invio resta possibile.', dove: PERMESSO, stato: permesso('2027-01-14', 9, 18) },
      { codice: '19', nome: 'Data passata', decisione: 'Semplificato', soluzione: 'Permessa, con una nota obbligatoria.', dove: FERIE, stato: ferie('2026-12-15', '2026-12-15') },
    ],
  },
  {
    gruppo: 'Dopo l’invio',
    casi: [
      { codice: '13', nome: 'Annullare una richiesta in attesa', decisione: 'Risolto', soluzione: 'Annullamento diretto, con una conferma.', dove: '/richieste/p-gennaio' },
      { codice: '14', nome: 'Annullare ferie approvate', decisione: 'Risolto', soluzione: 'Richiesta di annullamento all’HR.', dove: '/richieste/f-natale' },
      { codice: '15', nome: 'Modificare una richiesta', decisione: 'Semplificato', soluzione: 'Annulla e richiedi di nuovo, con il form già compilato.', dove: PERMESSO, stato: permesso('2027-01-08', 9, 11, { modifica: 'p-gennaio', toccato: false }) },
      { codice: '16', nome: 'Richiesta respinta', decisione: 'Risolto', soluzione: 'Motivo in evidenza e Richiedi di nuovo.', dove: '/richieste/f-marzo' },
      { codice: '24', nome: 'Notifiche negate', decisione: 'Semplificato', soluzione: 'Lo stato resta in cima ad Assenze.', dove: '/richieste/p-gennaio', stato: { notifiche: 'negate' } },
    ],
  },
  {
    gruppo: 'Rete e uscite',
    casi: [
      { codice: '18', nome: 'Senza rete al momento dell’invio', decisione: 'Semplificato', soluzione: 'Bozza salvata, invio a mano.', dove: FERIE, stato: { ...ferie('2027-02-15', '2027-02-19', { ultimo: 'mattina' }), rete: 'assente', aggiornato: '2026-12-22T09:12' } },
      { codice: '23', nome: 'Uscita dal form a metà', decisione: 'Risolto', soluzione: 'Un messaggio fa riprendere la richiesta.', dove: '/assenze', stato: ferie('2027-02-15', '2027-02-19') },
      { codice: 'S02', nome: 'Permessi non attivi in azienda', decisione: 'Risolto', soluzione: 'In Nuova richiesta la voce è spenta e una riga spiega perché.', dove: '/assenze', stato: { permessiAttivi: false } },
    ],
  },
]

export function apriCaso(c: Caso) {
  riparti(c.scenario, { destinazione: c.dove, passo: 'casi-limite', caso: c.codice, ...c.stato })
}
