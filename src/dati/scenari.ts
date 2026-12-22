import type { Giorno } from '../dominio/calendario'
import type { Apertura } from '../dominio/saldi'
import type { Evento, Ferie, Parte, Richiesta } from '../dominio/richieste'

/** Dati finti ma coerenti: ogni saldo dell’app si ricava dalle richieste qui sotto. */

const h = (testo: string) => {
  const [ore, min] = testo.split(':').map(Number)
  return ore * 60 + min
}

const decisa = (inviata: string, vista: string, esito: string, tipo: 'approvata' | 'respinta' = 'approvata'): Evento[] => [
  { tipo: 'inviata', quando: inviata },
  { tipo: 'vista', quando: vista },
  { tipo, quando: esito },
]

const ferie = (inizio: Giorno, fine = inizio, primo: Parte = 'intera', ultimo: Parte = 'intera'): Ferie => ({
  tipo: 'ferie', inizio, fine, primo, ultimo,
})

/** Eventi verosimili per lo storico: chiesta il giorno prima della data indicata, approvata il giorno dopo. */
const passata = (id: string, assenza: Richiesta['assenza'], chiesta: Giorno): Richiesta => ({
  id,
  assenza,
  stato: 'approvata',
  eventi: decisa(`${chiesta}T09:12`, `${chiesta}T11:40`, `${chiesta}T15:05`),
})

const permesso = (giorno: Giorno, da: string, a: string) => ({ tipo: 'permesso' as const, giorno, da: h(da), a: h(a) })

const storico2026: Richiesta[] = [
  passata('f-2026-01', ferie('2026-01-02'), '2025-12-15'),
  passata('p-2026-01', permesso('2026-01-15', '9:00', '13:00'), '2026-01-12'),
  passata('p-2026-02', permesso('2026-01-23', '14:00', '18:00'), '2026-01-20'),
  passata('p-2026-03', permesso('2026-02-12', '9:00', '18:00'), '2026-02-04'),
  passata('f-2026-02', ferie('2026-02-13', '2026-02-13', 'pomeriggio'), '2026-02-04'),
  passata('p-2026-04', permesso('2026-03-19', '14:00', '18:00'), '2026-03-16'),
  passata('f-2026-03', ferie('2026-04-07', '2026-04-10'), '2026-03-02'),
  passata('p-2026-05', permesso('2026-04-16', '14:30', '18:00'), '2026-04-14'),
  passata('p-2026-06', permesso('2026-04-29', '9:00', '13:00'), '2026-04-27'),
  passata('p-2026-07', permesso('2026-05-14', '9:00', '18:00'), '2026-05-06'),
  passata('f-2026-04', ferie('2026-06-01'), '2026-05-11'),
  passata('p-2026-08', permesso('2026-06-11', '9:00', '13:00'), '2026-06-09'),
  passata('f-2026-05', ferie('2026-06-22', '2026-06-26'), '2026-04-20'),
  passata('f-2026-06', ferie('2026-07-03'), '2026-06-15'),
  passata('p-2026-09', permesso('2026-07-09', '14:00', '18:00'), '2026-07-07'),
  passata('p-2026-10', permesso('2026-07-24', '16:00', '18:00'), '2026-07-22'),
  passata('f-2026-07', ferie('2026-08-10', '2026-08-14'), '2026-05-18'),
  passata('p-2026-11', permesso('2026-09-10', '9:00', '18:00'), '2026-09-03'),
  passata('p-2026-12', permesso('2026-09-25', '14:00', '18:00'), '2026-09-22'),
  passata('p-2026-13', permesso('2026-10-15', '9:00', '11:00'), '2026-10-13'),
  passata('p-2026-14', permesso('2026-10-30', '14:00', '18:00'), '2026-10-26'),
  passata('p-2026-15', permesso('2026-11-20', '14:00', '18:00'), '2026-11-17'),
  passata('p-2026-16', permesso('2026-12-03', '16:00', '18:00'), '2026-12-01'),
]

const diBase: Richiesta[] = [
  ...storico2026,
  {
    id: 'f-natale',
    assenza: ferie('2026-12-28', '2026-12-31'),
    stato: 'approvata',
    eventi: decisa('2026-11-09T10:26', '2026-11-09T14:10', '2026-11-10T09:32'),
  },
  {
    id: 'f-marzo',
    assenza: ferie('2027-03-24', '2027-03-26'),
    stato: 'respinta',
    motivo: 'In quei giorni c’è il rilascio di fine trimestre.',
    eventi: decisa('2026-12-11T15:32', '2026-12-14T09:10', '2026-12-16T12:04', 'respinta'),
  },
]

const permessoGennaio = (stato: 'in-attesa' | 'approvata'): Richiesta => ({
  id: 'p-gennaio',
  assenza: permesso('2027-01-08', '9:00', '11:00'),
  stato,
  eventi:
    stato === 'in-attesa'
      ? [{ tipo: 'inviata', quando: '2026-12-21T16:48' }]
      : decisa('2026-12-21T16:48', '2026-12-22T11:05', '2026-12-22T11:20'),
})

const febbraio = (fine: Giorno, ultimo: Parte, inizio = '2027-02-15'): Richiesta => ({
  id: 'f-febbraio',
  assenza: ferie(inizio, fine, 'intera', ultimo),
  stato: 'approvata',
  eventi: decisa('2026-12-22T09:41', '2026-12-22T11:05', '2026-12-23T10:20'),
})

const apertura2026: Apertura = { dal: '2026-01-01', residuo: { ferie: 4, permesso: 6 * 60 } }

export type IdScenario = 'predefinito' | 'primo-accesso' | 'residuo' | 'negativo'

export interface Scenario {
  adesso: string
  apertura: Apertura
  richieste: Richiesta[]
}

export const SCENARI: Record<IdScenario, Scenario> = {
  predefinito: {
    adesso: '2026-12-22T09:41',
    apertura: apertura2026,
    richieste: [...diBase, permessoGennaio('in-attesa')],
  },
  /** EC 20: assunzione a metà dicembre, prima maturazione il 1° gennaio. */
  'primo-accesso': {
    adesso: '2026-12-22T09:41',
    apertura: { dal: '2026-12-15', residuo: { ferie: 0, permesso: 0 } },
    richieste: [],
  },
  /** EC 12: a gennaio si vede il residuo del 2026 e la sua scadenza. */
  residuo: {
    adesso: '2027-01-11T09:41',
    apertura: apertura2026,
    richieste: [...diBase, permessoGennaio('approvata'), febbraio('2027-02-19', 'mattina')],
  },
  /** EC 02: 19 giorni approvati in anticipo portano il saldo a −1,5. */
  negativo: {
    adesso: '2027-02-26T09:41',
    apertura: apertura2026,
    richieste: [...diBase, permessoGennaio('approvata'), febbraio('2027-02-25', 'intera', '2027-02-01')],
  },
}
