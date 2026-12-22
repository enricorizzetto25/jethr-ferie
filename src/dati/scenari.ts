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

/**
 * Gli anni prima del 2026, dall’assunzione il 1° marzo 2023. Le ferie tornano con il residuo di apertura:
 * 19 giorni su 25, poi 31 e 31 su 30, ne restano 4. Dei permessi c’è solo qualche esempio.
 */
export const storicoPrecedente: Richiesta[] = [
  passata('f-2023-01', ferie('2023-04-24'), '2023-04-03'),
  passata('p-2023-01', permesso('2023-05-18', '9:00', '11:00'), '2023-05-16'),
  passata('f-2023-02', ferie('2023-06-23'), '2023-06-05'),
  passata('f-2023-03', ferie('2023-07-12', '2023-07-14'), '2023-05-29'),
  passata('f-2023-04', ferie('2023-08-07', '2023-08-18'), '2023-05-22'),
  passata('p-2023-02', permesso('2023-10-12', '14:00', '18:00'), '2023-10-10'),
  passata('f-2023-05', ferie('2023-11-02', '2023-11-03'), '2023-10-16'),
  passata('p-2023-03', permesso('2023-11-23', '16:00', '18:00'), '2023-11-21'),
  passata('f-2023-06', ferie('2023-12-27', '2023-12-29'), '2023-11-13'),
  passata('f-2024-01', ferie('2024-01-02', '2024-01-05'), '2023-11-13'),
  passata('p-2024-01', permesso('2024-02-08', '9:00', '13:00'), '2024-02-06'),
  passata('f-2024-02', ferie('2024-03-12', '2024-03-15'), '2024-02-19'),
  passata('f-2024-03', ferie('2024-04-26'), '2024-04-08'),
  passata('f-2024-04', ferie('2024-05-02', '2024-05-03'), '2024-04-08'),
  passata('p-2024-02', permesso('2024-05-23', '14:00', '18:00'), '2024-05-20'),
  passata('f-2024-05', ferie('2024-06-10', '2024-06-14'), '2024-04-22'),
  passata('f-2024-06', ferie('2024-08-05', '2024-08-16'), '2024-05-13'),
  passata('p-2024-03', permesso('2024-09-19', '9:00', '11:00'), '2024-09-17'),
  passata('f-2024-07', ferie('2024-10-31'), '2024-10-14'),
  passata('p-2024-04', permesso('2024-11-14', '15:00', '18:00'), '2024-11-12'),
  passata('f-2024-08', ferie('2024-12-23', '2024-12-24'), '2024-11-11'),
  passata('f-2024-09', ferie('2024-12-27', '2024-12-31'), '2024-11-11'),
  passata('f-2025-01', ferie('2025-01-02', '2025-01-03'), '2024-11-11'),
  passata('p-2025-01', permesso('2025-02-20', '9:00', '13:00'), '2025-02-18'),
  passata('p-2025-02', permesso('2025-03-27', '16:00', '18:00'), '2025-03-25'),
  passata('f-2025-02', ferie('2025-04-17', '2025-04-18'), '2025-03-24'),
  passata('f-2025-03', ferie('2025-04-22', '2025-04-24'), '2025-03-24'),
  passata('f-2025-04', ferie('2025-05-02'), '2025-04-07'),
  passata('p-2025-03', permesso('2025-05-15', '14:00', '18:00'), '2025-05-13'),
  passata('f-2025-05', ferie('2025-06-16', '2025-06-20'), '2025-04-28'),
  passata('f-2025-06', ferie('2025-08-04', '2025-08-14'), '2025-05-12'),
  passata('f-2025-07', ferie('2025-09-18', '2025-09-19'), '2025-09-01'),
  passata('p-2025-04', permesso('2025-10-09', '9:00', '11:00'), '2025-10-07'),
  {
    id: 'f-2025-08',
    assenza: ferie('2025-10-30', '2025-10-31'),
    stato: 'annullata',
    eventi: [
      { tipo: 'inviata', quando: '2025-10-13T09:12' },
      { tipo: 'annullata', quando: '2025-10-14T17:20' },
    ],
  },
  passata('p-2025-05', permesso('2025-11-13', '14:30', '18:00'), '2025-11-11'),
  passata('f-2025-09', ferie('2025-12-05'), '2025-11-17'),
  passata('f-2025-10', ferie('2025-12-22', '2025-12-24'), '2025-11-10'),
  passata('f-2025-11', ferie('2025-12-29', '2025-12-31'), '2025-11-10'),
]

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
  ...storicoPrecedente,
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
