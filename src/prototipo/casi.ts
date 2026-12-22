import { useEffect } from 'react'
import type { IdScenario } from '../dati/scenari'
import { riparti, type Modulo, type ModuloFerie, type ModuloPermesso, type Stato } from '../stato/negozio'

/** Scorciatoie agli edge case. I codici sono quelli dell’indice in Figma, pagina 05. */
export interface Caso {
  codice: string
  nome: string
  scenario?: IdScenario
  dove: string
  stato?: Partial<Stato>
}

const ferie = (inizio: string, fine: string, altro: Partial<ModuloFerie> = {}): { modulo: Modulo } => ({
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
      { codice: '01', nome: 'Più giorni di quelli che hai', dove: FERIE, stato: ferie('2027-02-01', '2027-02-25') },
      { codice: '02', nome: 'Saldo sotto zero', scenario: 'negativo', dove: '/saldo/ferie' },
      { codice: '03', nome: 'Saldo alla data, non di oggi', dove: FERIE, stato: ferie('2027-02-15', '2027-02-19', { ultimo: 'mattina' }) },
      { codice: '12', nome: 'Giorni dell’anno prima in scadenza', scenario: 'residuo', dove: '/saldo/ferie' },
      { codice: '20', nome: 'Primo mese, saldo a zero', scenario: 'primo-accesso', dove: '/assenze' },
      { codice: '25', nome: 'Giorni già promessi a ferie più avanti', scenario: 'residuo', dove: FERIE, stato: ferie('2027-01-18', '2027-02-04') },
    ],
  },
  {
    gruppo: 'Date e orari',
    casi: [
      { codice: '04', nome: 'Mezza giornata', dove: FERIE, stato: ferie('2027-01-15', '2027-01-15', { primo: 'pomeriggio' }) },
      { codice: '05', nome: 'Weekend e Pasquetta in mezzo', dove: FERIE, stato: ferie('2027-03-25', '2027-03-30') },
      { codice: '07', nome: 'Date già richieste', dove: FERIE, stato: ferie('2026-12-23', '2027-01-04') },
      { codice: '08', nome: 'Permesso a cavallo della pausa', dove: PERMESSO, stato: permesso('2027-01-14', 11, 15) },
      { codice: '10', nome: 'Permesso di una giornata intera', dove: PERMESSO, stato: permesso('2027-01-14', 9, 18) },
      { codice: '19', nome: 'Data passata', dove: FERIE, stato: ferie('2026-12-15', '2026-12-15') },
    ],
  },
  {
    gruppo: 'Dopo l’invio',
    casi: [
      { codice: '13', nome: 'Annullare una richiesta in attesa', dove: '/richieste/p-gennaio' },
      { codice: '14', nome: 'Annullare ferie approvate', dove: '/richieste/f-natale' },
      { codice: '15', nome: 'Modificare una richiesta', dove: PERMESSO, stato: permesso('2027-01-08', 9, 11, { modifica: 'p-gennaio', toccato: false }) },
      { codice: '16', nome: 'Richiesta respinta', dove: '/richieste/f-marzo' },
      { codice: '24', nome: 'Notifiche negate', dove: '/richieste/p-gennaio', stato: { notifiche: 'negate' } },
    ],
  },
  {
    gruppo: 'Rete e uscite',
    casi: [
      { codice: '18', nome: 'Senza rete al momento dell’invio', dove: FERIE, stato: { ...ferie('2027-02-15', '2027-02-19', { ultimo: 'mattina' }), rete: 'assente', aggiornato: '2026-12-22T09:12' } },
      { codice: '23', nome: 'Uscita dal form a metà', dove: '/assenze', stato: ferie('2027-02-15', '2027-02-19') },
      { codice: 'S02', nome: 'Permessi non attivi in azienda', dove: '/assenze', stato: { permessiAttivi: false } },
    ],
  },
]

export function apriCaso(c: Caso) {
  riparti(c.scenario, { destinazione: c.dove, ...c.stato })
}

const trovaCaso = (codice: string) => CASI.flatMap((g) => g.casi).find((c) => c.codice === codice.padStart(2, '0'))

/** Link diretti dal file Figma: ?caso=07 apre subito quell’edge case. */
export function useCasoDaLink() {
  useEffect(() => {
    const url = new URL(location.href)
    const caso = trovaCaso(url.searchParams.get('caso') ?? '')
    if (!caso) return
    apriCaso(caso)
    // Dal disco il browser non lascia cambiare l’indirizzo: ricaricando si riparte dallo stesso caso.
    if (url.protocol === 'file:') return
    url.searchParams.delete('caso')
    history.replaceState(history.state, '', url)
  }, [])
}
