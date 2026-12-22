import { describe, expect, it } from 'vitest'
import { SCENARI, storicoPrecedente, type IdScenario } from '../dati/scenari'
import { eLavorativo, festivi, giorniLavorativi, pasqua, prossimoLavorativo } from './calendario'
import { al, dalAl, dettaglio, numero, ore, periodo, riga, titolo } from './formato'
import { fini, giornoPieno, inizi, minutiLavorativi } from './orario'
import { applica, conflitti, inizioDi, occupateIl, puo, quantita, type Assenza, type Ferie, type Richiesta } from './richieste'
import { conto, movimentiFuturi, pianificati, prossimiMovimenti, residuoDaUsare, righeSaldo, saldoOggi, tornaPositivo, type Contesto } from './saldi'

const contesto = (id: IdScenario = 'predefinito', altre: Richiesta[] = []): Contesto => {
  const s = SCENARI[id]
  return { oggi: s.adesso.slice(0, 10), apertura: s.apertura, richieste: [...s.richieste, ...altre] }
}
const ferie = (inizio: string, fine = inizio, primo: Ferie['primo'] = 'intera', ultimo: Ferie['ultimo'] = 'intera'): Ferie => ({ tipo: 'ferie', inizio, fine, primo, ultimo })
const permesso = (giorno: string, da: number, a: number): Assenza => ({ tipo: 'permesso', giorno, da: da * 60, a: a * 60 })
const richiesta = (assenza: Assenza, stato: Richiesta['stato'] = 'in-attesa', id = 'x'): Richiesta => ({ id, assenza, stato, eventi: [] })

describe('calendario', () => {
  it('calcola Pasqua e Pasquetta', () => {
    expect(pasqua(2026)).toBe('2026-04-05')
    expect(pasqua(2027)).toBe('2027-03-28')
    expect(festivi(2027).get('2027-03-29')).toBe('Lunedì dell’Angelo')
  })
  it('conta il 4 ottobre come festivo solo dal 2026', () => {
    expect(festivi(2025).has('2025-10-04')).toBe(false)
    expect(eLavorativo('2027-10-04')).toBe(false)
  })
  it('salta weekend e festivi (EC 05)', () => {
    expect(giorniLavorativi('2026-12-21', '2027-01-07')).toHaveLength(11)
    expect(prossimoLavorativo('2026-12-24')).toBe('2026-12-28')
  })
})

describe('orario', () => {
  it('non conta la pausa (EC 08)', () => {
    expect(minutiLavorativi({ da: 11 * 60, a: 15 * 60 })).toBe(180)
    expect(minutiLavorativi({ da: 9 * 60, a: 18 * 60 })).toBe(480)
  })
  it('propone solo orari possibili', () => {
    expect(inizi([])).toHaveLength(16)
    expect(inizi([])).not.toContain(13 * 60)
    expect(fini(14 * 60, [])).toEqual([870, 900, 930, 960, 990, 1020, 1050, 1080])
  })
  it('toglie le ore già chieste e non le attraversa (EC 07)', () => {
    const occupate = [{ da: 600, a: 660 }]
    expect(inizi(occupate)).not.toContain(600)
    expect(inizi(occupate)).toContain(660)
    expect(fini(540, occupate)).toEqual([570, 600])
    expect(giornoPieno([{ da: 540, a: 1080 }])).toBe(true)
  })
})

describe('quantità', () => {
  it('gestisce le mezze giornate (EC 04)', () => {
    expect(quantita(ferie('2027-02-15', '2027-02-19', 'intera', 'mattina'))).toBe(4.5)
    expect(quantita(ferie('2027-02-15', '2027-02-19', 'pomeriggio', 'mattina'))).toBe(4)
    expect(quantita(ferie('2027-02-15', '2027-02-15', 'mattina'))).toBe(0.5)
  })
})

describe('saldi dello scenario di base', () => {
  const c = contesto()
  it('tornano con lo storico', () => {
    expect(saldoOggi(c, 'ferie')).toBe(16.5)
    expect(saldoOggi(c, 'permesso')).toBe(20.5 * 60)
    expect(pianificati(c, 'ferie')).toBe(4)
    expect(pianificati(c, 'permesso')).toBe(120)
    expect(righeSaldo(c, 'ferie')).toEqual({ anno: 2026, residuo: 4, maturati: 30, goduti: 17.5, oggi: 16.5 })
    expect(righeSaldo(c, 'permesso')).toEqual({ anno: 2026, residuo: 360, maturati: 84 * 60, goduti: 69.5 * 60, oggi: 1230 })
  })
  it('non sono mai andati sotto zero durante l’anno', () => {
    for (const tipo of ['ferie', 'permesso'] as const) {
      const giorni = c.richieste.filter((r) => r.assenza.tipo === tipo && inizioDi(r.assenza) <= c.oggi).map((r) => inizioDi(r.assenza))
      for (const oggi of giorni) expect(saldoOggi({ ...c, oggi }, tipo), `${tipo} al ${oggi}`).toBeGreaterThanOrEqual(0)
    }
  })
  it('usano solo giorni lavorativi e non si sovrappongono', () => {
    for (const r of c.richieste) {
      expect(eLavorativo(inizioDi(r.assenza)), r.id).toBe(true)
      expect(conflitti(r.assenza, c.richieste, r.id), r.id).toEqual([])
    }
  })
  it('elenca i prossimi movimenti di S08', () => {
    expect(prossimiMovimenti(c, 'ferie').map((m) => [m.data, m.quantita, m.saldo])).toEqual([
      ['2026-12-28', -4, 12.5],
      ['2027-01-01', 2.5, 15],
      ['2027-02-01', 2.5, 17.5],
    ])
    expect(prossimiMovimenti(c, 'permesso').map((m) => m.saldo / 60)).toEqual([27.5, 25.5, 32.5])
  })
})

describe('conto di una nuova richiesta', () => {
  it('usa il saldo alla data (EC 03)', () => {
    expect(conto(contesto(), ferie('2027-02-15', '2027-02-19', 'intera', 'mattina'))).toEqual({ chiesti: 4.5, allaData: 17.5, restano: 13, scopre: undefined })
    expect(conto(contesto(), permesso('2027-01-14', 14, 18))).toMatchObject({ allaData: 25.5 * 60, restano: 21.5 * 60 })
  })
  it('segnala quando supera il saldo (EC 01)', () => {
    expect(conto(contesto(), ferie('2027-02-01', '2027-02-25'))).toMatchObject({ chiesti: 19, restano: -1.5 })
  })
  it('conta da oggi una data passata (EC 19)', () => {
    expect(conto(contesto(), ferie('2026-12-15'))).toMatchObject({ allaData: 16.5, restano: 15.5 })
  })
  it('avvisa se scopre una richiesta successiva', () => {
    const dopo = richiesta(ferie('2027-02-15', '2027-02-26'), 'approvata', 'dopo')
    const c = conto(contesto('predefinito', [dopo]), ferie('2027-01-11', '2027-01-20'))
    expect(c.restano).toBe(7)
    expect(c.scopre).toMatchObject({ richiesta: { id: 'dopo' }, oltre: 0.5 })
  })
  it('non conta la richiesta che sta sostituendo (EC 15)', () => {
    const vecchia = richiesta(ferie('2027-02-15', '2027-02-19'), 'in-attesa', 'vecchia')
    expect(conto(contesto('predefinito', [vecchia]), ferie('2027-02-15', '2027-02-18'), 'vecchia').restano).toBe(13.5)
  })
  it('una bozza non impegna il saldo', () => {
    expect(pianificati(contesto('predefinito', [richiesta(ferie('2027-02-15'), 'bozza')]), 'ferie')).toBe(4)
  })
})

describe('altri scenari', () => {
  it('residuo in scadenza (EC 12)', () => {
    const c = contesto('residuo')
    expect(saldoOggi(c, 'ferie')).toBe(15)
    expect(residuoDaUsare(c)).toEqual({ giorni: 12.5, anno: 2026, entro: '2028-06-30' })
    expect(residuoDaUsare(contesto())).toBeNull()
  })
  it('saldo negativo e ritorno in positivo (EC 02)', () => {
    const c = contesto('negativo')
    expect(saldoOggi(c, 'ferie')).toBe(-1.5)
    expect(tornaPositivo(c, 'ferie')).toBe('2027-03-01')
  })
  it('primo mese a zero (EC 20)', () => {
    const c = contesto('primo-accesso')
    expect(saldoOggi(c, 'ferie')).toBe(0)
    expect(movimentiFuturi(c, 'ferie', '2027-01-31')).toMatchObject([{ data: '2027-01-01', saldo: 2.5 }])
  })
})

describe('sovrapposizioni (EC 07)', () => {
  const c = contesto()
  it('trova i giorni già chiesti dentro l’intervallo', () => {
    expect(conflitti(ferie('2026-12-21', '2026-12-31'), c.richieste)[0].giorni).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'])
  })
  it('accetta ferie il pomeriggio se il permesso è la mattina', () => {
    expect(conflitti(ferie('2027-01-08'), c.richieste)).toHaveLength(1)
    expect(conflitti(ferie('2027-01-08', '2027-01-08', 'pomeriggio'), c.richieste)).toHaveLength(0)
    expect(occupateIl('2027-01-08', c.richieste)).toEqual([{ da: 540, a: 660 }])
  })
})

describe('stati della richiesta', () => {
  const r = richiesta(ferie('2027-02-15'))
  const quando = '2026-12-22T11:05'
  it('segue il percorso dell’approvazione', () => {
    const vista = applica(r, { chi: 'hr', fa: 'vede' }, quando)
    const ok = applica(vista, { chi: 'hr', fa: 'approva' }, quando)
    expect(ok.stato).toBe('approvata')
    expect(ok.eventi.map((e) => e.tipo)).toEqual(['vista', 'approvata'])
    expect(puo(ok, 'annulla')).toBe(false)
    const chiesto = applica(ok, { chi: 'dipendente', fa: 'chiedi-annullamento' }, quando)
    expect(chiesto.stato).toBe('annullamento-richiesto')
    expect(applica(chiesto, { chi: 'hr', fa: 'nega-annullamento' }, quando).stato).toBe('approvata')
    expect(applica(chiesto, { chi: 'hr', fa: 'conferma-annullamento' }, quando).stato).toBe('annullata')
  })
  it('non respinge senza un motivo (EC 16)', () => {
    expect(applica(r, { chi: 'hr', fa: 'respingi', motivo: '  ' }, quando).stato).toBe('in-attesa')
    expect(applica(r, { chi: 'hr', fa: 'respingi', motivo: 'Rilascio' }, quando)).toMatchObject({ stato: 'respinta', motivo: 'Rilascio' })
  })
  it('ignora le azioni fuori posto', () => {
    expect(applica({ ...r, stato: 'annullata' }, { chi: 'hr', fa: 'approva' }, quando).stato).toBe('annullata')
  })
})

describe('testi', () => {
  it('scrive numeri, ore e date in italiano', () => {
    expect(numero(-1.5)).toBe('−1,5')
    expect(ore(1290)).toBe('21 h 30 min')
    expect(ore(0)).toBe('0 h')
    expect(periodo('2027-02-15', '2027-02-19', true)).toBe('15-19 febbraio 2027')
    expect(periodo('2026-12-30', '2027-01-05')).toBe('30 dicembre - 5 gennaio')
    expect(al('2027-01-08')).toBe('all’')
    expect(dalAl('2026-12-28', '2026-12-31')).toBe('dal 28 al 31 dicembre')
    expect(titolo(permesso('2027-01-08', 9, 11))).toBe('Permesso, 8 gennaio')
    expect(riga(permesso('2027-01-08', 9, 11))).toBe('9:00-11:00, 2 h')
    expect(dettaglio(ferie('2027-02-15', '2027-02-19', 'intera', 'mattina'))).toBe('4,5 giorni, venerdì solo la mattina')
    expect(dettaglio(ferie('2027-02-15', '2027-02-15', 'mattina'))).toBe('Mezza giornata, solo la mattina')
  })
})

describe('storico prima dell’apertura', () => {
  const quando = (r: Richiesta) => inizioDi(r.assenza)

  it('non cambia il saldo: è già dentro il residuo', () => {
    const senza = contesto()
    senza.richieste = senza.richieste.filter((r) => !storicoPrecedente.includes(r))
    for (const tipo of ['ferie', 'permesso'] as const) {
      expect(saldoOggi(contesto(), tipo)).toBe(saldoOggi(senza, tipo))
      expect(righeSaldo(contesto(), tipo)).toEqual(righeSaldo(senza, tipo))
    }
  })
  it('conta una richiesta arrivata dopo l’apertura per un giorno di prima (EC 10)', () => {
    const tardiva = { ...richiesta(ferie('2025-12-19'), 'approvata'), eventi: [{ tipo: 'inviata' as const, quando: '2026-12-21T10:00' }] }
    expect(saldoOggi(contesto('predefinito', [tardiva]), 'ferie')).toBe(saldoOggi(contesto(), 'ferie') - 1)
  })
  it('torna con il residuo di apertura', () => {
    const usati = storicoPrecedente
      .filter((r) => r.assenza.tipo === 'ferie' && r.stato === 'approvata')
      .reduce((t, r) => t + quantita(r.assenza), 0)
    // Dal 1° marzo 2023: 10 mesi, poi due anni interi, a 2,5 giorni al mese.
    expect(34 * 2.5 - usati).toBe(SCENARI.predefinito.apertura.residuo.ferie)
  })
  it('usa solo giorni lavorativi, in ordine e senza sovrapposizioni', () => {
    for (const r of storicoPrecedente) {
      expect(eLavorativo(quando(r)), r.id).toBe(true)
      if (r.assenza.tipo === 'ferie') expect(eLavorativo(r.assenza.fine), r.id).toBe(true)
      expect(r.eventi[0].quando < quando(r), r.id).toBe(true)
      expect(eLavorativo(r.eventi[0].quando.slice(0, 10)), r.id).toBe(true)
    }
    expect(storicoPrecedente.map(quando)).toEqual(storicoPrecedente.map(quando).sort())
    expect(storicoPrecedente.flatMap((r) => conflitti(r.assenza, storicoPrecedente, r.id))).toEqual([])
  })
})
