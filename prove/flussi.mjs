/**
 * Prova dei flussi nel browser vero: i sei compiti del piano di test, gli edge case, Indietro,
 * il testo al 200% e un controllo automatico di accessibilità.
 *
 *   npm run dev          in un terminale
 *   npm run prova        in un altro (serve Chrome installato)
 *   npm run prova -- 'EC 18|axe'     solo alcune
 */
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright-core'

const BASE = process.env.INDIRIZZO ?? 'http://localhost:5173/'
const FOTO = process.env.FOTO
const solo = process.argv[2]

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' })
let falliti = 0
let riusciti = 0

const uguale = (avuto, atteso, cosa) => {
  if (String(avuto) !== String(atteso)) throw new Error(`${cosa}: atteso «${atteso}», trovato «${avuto}»`)
}

const elenco = []
const prova = (nome, svolgi, opzioni) => {
  if (!solo || new RegExp(solo).test(nome)) elenco.push({ nome, svolgi, opzioni })
}

async function esegui({ nome, svolgi, opzioni }) {
  const contesto = await browser.newContext({
    viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, locale: 'it-IT', reducedMotion: 'reduce', ...opzioni,
  })
  const p = await contesto.newPage()
  p.setDefaultTimeout(4000)
  const errori = []
  p.on('console', (m) => m.type() === 'error' && errori.push(m.text()))
  p.on('pageerror', (e) => errori.push(e.message))
  const t = {
    p,
    apri: async (cosa = '') => {
      await p.goto(BASE + cosa)
      await p.getByRole('main').first().waitFor()
      await p.waitForTimeout(900)
    },
    tocca: async (nomeAccessibile, ruolo = 'button') => {
      await p.getByRole(ruolo, { name: nomeAccessibile }).first().tap()
      await p.waitForTimeout(250)
    },
    // La casella vera è nascosta: si tocca la riga, come fa una persona.
    spunta: async (testo) => {
      await p.getByRole('dialog').getByText(testo, { exact: true }).tap()
      await p.waitForTimeout(200)
    },
    vede: (testo) => p.getByText(testo).first().waitFor(),
    nonVede: async (testo) => uguale(await p.getByText(testo).count(), 0, `«${testo}» non dovrebbe esserci`),
    riepilogo: () => p.locator('#riepilogo').innerText(),
    mese: async (quanti) => {
      for (let i = 0; i < quanti; i++) await t.tocca(/successivo|Avanti/i)
    },
    hr: async (svolgiHR) => {
      await t.tocca(/Simula HR,/)
      await svolgiHR()
      await p.waitForTimeout(300)
      if (await p.getByRole('dialog', { name: 'Simula HR' }).count()) await p.goBack()
      await p.waitForTimeout(400)
    },
    foto: (n) => FOTO && p.screenshot({ path: `${FOTO}/${n}.png` }),
  }
  try {
    await svolgi(t)
    if (errori.length) throw new Error(`errori in console: ${errori.join(' | ').slice(0, 500)}`)
    riusciti++
    console.log(`  ok  ${nome}`)
  } catch (e) {
    falliti++
    console.log(`  NO  ${nome}\n      ${e.message.split('\n').slice(0, 6).join('\n      ')}`)
    await t.foto(`errore-${nome.replace(/[^\wàèéìòù]+/g, '-')}`)
  }
  await contesto.close()
}

/* I sei compiti */

prova('compito 1: saldo di ferie in Assenze e nel dettaglio', async (t) => {
  await t.apri()
  await t.vede('16,5')
  await t.vede('4 già pianificati')
  await t.tocca(/^Ferie 16,5/, 'link')
  await t.vede('Saldo ferie')
  await t.vede('arrivi a 12,5')
  await t.vede('−17,5')
  await t.p.goBack()
  await t.vede('Saldo di oggi')
})

const chiediFebbraio = async (t) => {
  await t.tocca('Nuova richiesta')
  await t.tocca(/^Ferie/)
  await t.mese(2)
  await t.tocca(/15 febbraio 2027/)
  uguale((await t.riepilogo()).split('\n')[0], '1 giorno lavorativo, ne restano 16,5', 'dopo il primo tocco')
  await t.tocca(/19 febbraio 2027/)
  await t.tocca('Mattina', 'radio')
}

prova('compito 2: ferie 15-19 febbraio, venerdì solo la mattina', async (t) => {
  await t.apri()
  await chiediFebbraio(t)
  uguale((await t.riepilogo()).replace(/\n+/g, ' '), '4,5 giorni lavorativi, ne restano 13 Al 15 febbraio avrai 17,5 giorni.', 'riepilogo')
  await t.tocca('Invia richiesta')
  await t.vede('Richiesta inviata')
  await t.vede('4,5 giorni, venerdì solo la mattina')
  await t.vede('Al 15 febbraio ti restano 13 giorni.')
  await t.foto('s05')
  // Indietro non torna al form già inviato.
  await t.p.goBack()
  await t.vede('Ferie, 15-19 febbraio')
  await t.vede('8,5 già pianificati')
})

prova('compito 3: permesso 14 gennaio dalle 14', async (t) => {
  await t.apri()
  await t.tocca('Nuova richiesta')
  await t.tocca(/^Permesso/)
  await t.tocca(/^Giorno/)
  await t.mese(1)
  await t.tocca(/14 gennaio 2027/)
  await t.tocca(/^Dalle/)
  await t.tocca(/^14:00/, 'option')
  await t.vede('Fino a che ora?')
  await t.tocca(/^18:00/, 'option')
  uguale((await t.riepilogo()).replace(/\n+/g, ' '), '4 h di permesso, restano 21 h 30 min Al 14 gennaio avrai 25 h 30 min.', 'riepilogo')
  await t.foto('s04')
  // Spostare l’inizio dopo la fine la svuota; se la fine resta valida non la richiede.
  await t.tocca(/^Dalle/)
  await t.tocca(/^15:00/, 'option')
  await t.p.waitForTimeout(300)
  uguale(await t.p.getByRole('dialog').count(), 0, 'il foglio si chiude se la fine è ancora valida')
  await t.tocca('Invia richiesta')
  await t.vede('15:00-18:00, 3 h')
})

prova('compito 4: più giorni del saldo, l’avviso non blocca', async (t) => {
  await t.apri('?caso=01')
  await t.vede('19 giorni lavorativi, 1,5 oltre il saldo')
  await t.foto('ec01')
  await t.tocca('Invia richiesta')
  await t.vede('Al 1° febbraio vai oltre il saldo di 1,5 giorni: decide l’HR.')
  await t.hr(async () => {
    await t.vede('Se approvi, 1,5 giorni in anticipo.')
    await t.tocca('Approva in anticipo')
  })
  await t.vede('Approvata')
})

prova('compito 5: l’HR respinge con un motivo e arriva la notifica', async (t) => {
  await t.apri()
  await chiediFebbraio(t)
  await t.tocca('Invia richiesta')
  await t.vede('Trovi la risposta in Assenze')
  await t.tocca('Attiva notifiche')
  await t.tocca('Consenti')
  await t.vede('Ti avvisiamo appena risponde')
  await t.tocca('Torna ad Assenze')
  await t.hr(async () => {
    await t.p.getByRole('button', { name: 'Respingi' }).last().tap()
    await t.tocca('Respingi richiesta')
    await t.vede('Scrivi il motivo: Giulia lo legge nella richiesta.')
    await t.p.getByRole('textbox').fill('Quella settimana c’è l’inventario.')
    await t.tocca('Respingi richiesta')
  })
  await t.vede('Ferie respinte')
  await t.foto('n01')
  await t.tocca(/^Ferie respinte/)
  await t.vede('Quella settimana c’è l’inventario.')
  await t.foto('s06-respinta')
  await t.tocca('Richiedi di nuovo')
  uguale((await t.riepilogo()).split('\n')[0], '4,5 giorni lavorativi, ne restano 13', 'form già compilato')
})

prova('compito 6: annullare in attesa e chiedere di annullare', async (t) => {
  await t.apri()
  await t.tocca(/^Permesso, 8 gennaio/, 'link')
  await t.tocca('Annulla richiesta')
  await t.vede('Annullare la richiesta?')
  uguale(await t.p.evaluate(() => document.activeElement?.textContent), 'Tieni la richiesta', 'focus iniziale')
  await t.p.goBack()
  await t.p.waitForTimeout(300)
  uguale(await t.p.getByRole('alertdialog').count(), 0, 'Indietro chiude il foglio')
  await t.vede('In attesa di approvazione')
  await t.tocca('Annulla richiesta')
  await t.p.waitForTimeout(500)
  await t.p.getByRole('alertdialog').getByRole('button', { name: 'Annulla richiesta' }).tap()
  await t.vede('Le 2 h sono di nuovo libere.')
  await t.p.goBack()
  await t.tocca(/^Ferie, 28-31 dicembre/, 'link')
  await t.tocca('Chiedi all’HR di annullare')
  await t.p.waitForTimeout(500)
  await t.p.getByRole('alertdialog').getByRole('button', { name: 'Chiedi all’HR di annullare' }).tap()
  await t.vede('Le ferie restano approvate')
  await t.hr(() => t.tocca('Conferma annullamento'))
  await t.vede('I 4 giorni sono di nuovo liberi.')
})

/* Edge case */

const casi = {
  '02': ['Hai usato 1,5 giorni in anticipo', 'Torni in positivo il 1° marzo.', '−1,5 giorni'],
  '03': ['4,5 giorni lavorativi, ne restano 13'],
  '04': ['Mezza giornata, ne restano 14,5'],
  '05': ['3 giorni lavorativi, ne restano 17'],
  '07': ['Date già richieste', 'Dal 28 al 31 dicembre hai ferie approvate. Scegli date che non le includono.'],
  '08': ['3 h di permesso, restano 22 h 30 min', 'Pausa esclusa. Al 14 gennaio avrai 25 h 30 min.'],
  '10': ['È una giornata intera', '8 h di permesso, restano 17 h 30 min'],
  '12': ['12,5 giorni del 2026 da usare', 'Hai tempo fino al 30 giugno 2028.'],
  '13': ['Annulla richiesta', '9:00-11:00, 2 h'],
  '14': ['Chiedi all’HR di annullare'],
  '15': ['Quando invii, sostituisce la richiesta di permesso dell’8 gennaio.'],
  '16': ['In quei giorni c’è il rilascio di fine trimestre.'],
  '19': ['1 giorno lavorativo, ne restano 15,5', 'Data passata: aggiungi una nota per l’HR.'],
  '20': ['Nessuna richiesta, per ora', '+2,5 il 1° gennaio', '+7 h il 1° gennaio'],
  '24': ['Trovi la risposta in Assenze'],
  '25': ['14 giorni lavorativi, ne resta 1', 'Così per le ferie del 15-19 febbraio andresti oltre il saldo di 1 giorno.'],
}
for (const [codice, testi] of Object.entries(casi))
  prova(`EC ${codice}`, async (t) => {
    await t.apri(`?caso=${codice}`)
    for (const testo of testi) await t.vede(testo)
    await t.foto(`ec${codice}`)
  })

prova('EC 07: con date sovrapposte non si invia', async (t) => {
  await t.apri('?caso=07')
  uguale(await t.p.getByRole('button', { name: 'Invia richiesta' }).isDisabled(), true, 'Invia disattivato')
})

prova('EC 10: passare a ferie tiene il giorno', async (t) => {
  await t.apri('?caso=10')
  await t.tocca('Passa a ferie')
  uguale((await t.riepilogo()).split('\n')[0], '1 giorno lavorativo, ne restano 14', 'riepilogo')
})

prova('EC 15: la nuova richiesta sostituisce la vecchia, che non conta nel saldo', async (t) => {
  await t.apri('?caso=15')
  await t.vede('2 h di permesso, restano 25 h 30 min')
  await t.tocca(/^Alle/)
  await t.tocca(/^12:00/, 'option')
  await t.tocca('Invia richiesta')
  await t.tocca('Torna ad Assenze')
  await t.vede('9:00-12:00, 3 h')
  await t.vede('3 h già pianificate')
})

prova('EC 15: l’HR approva mentre si modifica', async (t) => {
  await t.apri('?caso=15')
  await t.hr(() => t.tocca('Approva'))
  await t.vede('L’HR ha appena approvato la richiesta')
  uguale(await t.p.getByRole('button', { name: 'Invia richiesta' }).isDisabled(), true, 'Invia disattivato')
})

prova('EC 17: due tocchi, una richiesta', async (t) => {
  await t.apri('?caso=03')
  const invia = t.p.getByRole('button', { name: 'Invia richiesta' })
  const r = await invia.boundingBox()
  await t.p.touchscreen.tap(r.x + 50, r.y + 20)
  await t.p.touchscreen.tap(r.x + 50, r.y + 20)
  await t.vede('Richiesta inviata')
  await t.tocca('Torna ad Assenze')
  uguale(await t.p.getByRole('link', { name: /Ferie, 15-19 febbraio/ }).count(), 1, 'richieste create')
})

prova('EC 18: senza rete diventa bozza e si invia dopo', async (t) => {
  await t.apri('?caso=18')
  await t.tocca('Invia richiesta')
  await t.vede('Sei offline, la richiesta è in bozza')
  await t.foto('ec18')
  await t.tocca('Annulla')
  await t.vede('Sei offline')
  await t.vede('Saldi e richieste aggiornati alle 9:12 di oggi.')
  await t.vede('4,5 giorni, da inviare')
  await t.foto('ec18-assenze')
  await t.nonVede('Richiesta non inviata')
  await t.hr(() => t.tocca('Buona', 'radio'))
  await t.tocca(/^Ferie, 15-19 febbraio/, 'link')
  await t.tocca('Invia richiesta')
  await t.vede('Richiesta inviata')
  await t.tocca('Torna ad Assenze')
  await t.nonVede('da inviare')
})

prova('EC 18: senza rete il telefono non sa ancora la risposta dell’HR', async (t) => {
  await t.apri()
  await t.hr(async () => {
    await t.tocca('Assente', 'radio')
    await t.tocca('Approva')
  })
  await t.p.getByRole('link', { name: /Permesso, 8 gennaio.*In attesa/ }).waitFor()
  await t.hr(() => t.tocca('Buona', 'radio'))
  await t.p.getByRole('link', { name: /Permesso, 8 gennaio.*Approvata/ }).waitFor()
})

prova('EC 19: senza nota il focus va sulla nota', async (t) => {
  await t.apri('?caso=19')
  await t.tocca('Invia richiesta')
  await t.vede('Scrivi una nota: spiega all’HR perché la chiedi ora.')
  uguale(await t.p.evaluate(() => document.activeElement?.tagName), 'TEXTAREA', 'focus')
  await t.foto('ec19')
  await t.p.keyboard.type('Ero in malattia, me ne sono accorta dopo.')
  await t.tocca('Invia richiesta')
  await t.vede('Richiesta inviata')
})

prova('EC 23: uscire dal form e riprendere', async (t) => {
  await t.apri()
  await chiediFebbraio(t)
  await t.tocca('Annulla')
  await t.vede('Richiesta non inviata')
  await t.foto('ec23')
  await t.tocca('Riprendi')
  uguale((await t.riepilogo()).split('\n')[0], '4,5 giorni lavorativi, ne restano 13', 'dati conservati')
  await t.p.goBack()
  await t.vede('Richiesta non inviata')
  await t.tocca('Vedi tutte', 'link')
  await t.p.waitForTimeout(400)
  await t.nonVede('Richiesta non inviata')
})

prova('EC 23: un form aperto e basta non lascia messaggi', async (t) => {
  await t.apri()
  await t.tocca('Nuova richiesta')
  await t.tocca(/^Permesso/)
  await t.p.goBack()
  await t.vede('Saldo di oggi')
  await t.nonVede('Richiesta non inviata')
})

prova('S02: permessi non attivi', async (t) => {
  await t.apri('?caso=S02')
  await t.tocca('Nuova richiesta')
  await t.vede('I permessi a ore non sono attivi per la tua azienda. Per informazioni scrivi all’HR.')
  uguale(await t.p.getByRole('button', { name: /^Permesso/ }).isDisabled(), true, 'Permesso disattivato')
  await t.foto('s02')
})

prova('S01: errore di caricamento e Riprova', async (t) => {
  await t.apri()
  await t.hr(() => t.tocca('Errore', 'radio'))
  await t.vede('Non riusciamo ad aggiornare le richieste')
  await t.foto('s01-errore')
  await t.tocca('Riprova')
  await t.vede('Non riusciamo ad aggiornare le richieste')
})

prova('S07: filtri, elenco vuoto, ritorno dal dettaglio', async (t) => {
  await t.apri('#/storico')
  await t.foto('s07')
  await t.tocca('Filtra per stato')
  await t.spunta('Respinta')
  await t.foto('s07-filtro')
  await t.tocca('Mostra 1 richiesta')
  await t.tocca(/^Ferie, 24-26 marzo/, 'link')
  await t.vede('Motivo dell’HR')
  await t.tocca('Indietro, Storico')
  await t.p.getByRole('button', { name: 'Stato: Respinta' }).waitFor()
  await t.tocca('Filtra per tipo')
  await t.spunta('Permesso')
  await t.tocca('Mostra 0 richieste')
  await t.vede('Nessun permesso respinto')
  await t.foto('s07-vuoto')
  await t.tocca('Togli i filtri')
  await t.vede('Marzo 2027')
})

prova('Indietro chiude prima il foglio, poi la schermata', async (t) => {
  await t.apri()
  await t.tocca('Nuova richiesta')
  await t.p.goBack()
  await t.p.waitForTimeout(400)
  uguale(await t.p.getByRole('dialog').count(), 0, 'foglio chiuso')
  await t.vede('Saldo di oggi')
})

prova('solo tastiera: chiedere un giorno di ferie', async (t) => {
  await t.apri('#/richiesta/ferie')
  const { keyboard } = t.p
  for (let i = 0; i < 12; i++) {
    await keyboard.press('Tab')
    if (await t.p.evaluate(() => document.activeElement?.getAttribute('aria-label')?.includes('dicembre 2026') ?? false)) break
  }
  await keyboard.press('ArrowRight')
  await keyboard.press('Enter')
  uguale((await t.riepilogo()).split('\n')[0], '1 giorno lavorativo, ne restano 15,5', 'riepilogo')
}, { isMobile: false, hasTouch: false })

/* Le tre prove per la scelta dell’ora. Con la definitiva ne resta una. */

const PROVE = { sistema: /^A\. /, ruote: /^B\. /, elenco: /^C\. / }
const apriProva = async (t, quale) => {
  await t.apri()
  await t.tocca(/Simula HR,/)
  await t.tocca(PROVE[quale])
  await t.p.waitForTimeout(400)
  await t.vede('Richiesta permesso')
}
const fascia = async (t) => (await t.p.getByRole('region', { name: 'La tua giornata' }).innerText()).split('\n')[1]
/** Scorre una ruota come un dito: si muove e poi si ferma dove capita. */
const scorri = async (t, nome, righe) => {
  await t.p.getByRole('spinbutton', { name: nome }).evaluate((e, n) => (e.scrollTop += n * e.firstElementChild.offsetHeight + 7), righe)
  await t.p.waitForTimeout(500)
}
const valore = (t, nome) => t.p.getByRole('spinbutton', { name: nome }).getAttribute('aria-valuetext')

prova('ora, prova A: ruote di sistema, un orario alla volta', async (t) => {
  await apriProva(t, 'sistema')
  await t.tocca(/^Dalle/)
  uguale(await valore(t, 'Ora'), '09', 'si parte dall’inizio della giornata')
  await scorri(t, 'Ora', 5)
  uguale(await valore(t, 'Ora'), '14', 'dopo lo scorrimento')
  await scorri(t, 'Ora', 8)
  uguale(`${await valore(t, 'Ora')}:${await valore(t, 'Minuti')}`, '17:30', 'fuori orario torna all’ultimo inizio possibile')
  await t.p.getByRole('spinbutton', { name: 'Minuti' }).press('ArrowUp')
  await t.p.getByRole('dialog').getByText('16', { exact: true }).tap()
  await t.p.waitForTimeout(400)
  await t.tocca('Avanti')
  await t.vede('Fino a che ora?')
  uguale(await valore(t, 'Ora'), '17', 'la fine propone un’ora dopo')
  await t.p.getByRole('spinbutton', { name: 'Minuti' }).press('ArrowDown')
  await t.tocca('Fatto')
  await t.p.waitForTimeout(300)
  uguale(await fascia(t), '16:00-17:30', 'orario scelto')
})

prova('ora, prova B: Dalle e Alle insieme, la durata resta', async (t) => {
  await apriProva(t, 'ruote')
  await t.tocca(/^Dalle/)
  await scorri(t, 'Dalle, ora', 4)
  await t.vede('1 h di permesso, restano 24 h 30 min')
  uguale(await valore(t, 'Dalle, ora'), '14', 'la pausa non c’è: dopo le 12 vengono le 14')
  await t.p.getByRole('dialog').getByText('Alle', { exact: true }).tap()
  await t.p.waitForTimeout(300)
  await t.p.getByRole('spinbutton', { name: 'Alle, ora' }).press('End')
  await t.vede('4 h di permesso, restano 21 h 30 min')
  await t.p.goBack()
  await t.p.waitForTimeout(400)
  uguale(await fascia(t), 'orario 9:00-18:00', 'chiudere senza confermare non cambia niente')
  await t.tocca(/^Dalle/)
  await t.tocca('Conferma')
  await t.p.waitForTimeout(300)
  uguale(await fascia(t), '9:00-10:00', 'orario proposto')
})

prova('ora, prova C: tre tocchi, anche dalla tastiera', async (t) => {
  await apriProva(t, 'elenco')
  await t.tocca(/^Dalle/)
  await t.tocca(/^16:00/, 'option')
  await t.tocca(/^17:30.*1 h 30 min/, 'option')
  await t.p.waitForTimeout(300)
  uguale(await fascia(t), '16:00-17:30', 'orario scelto')
  await t.tocca(/^Alle/)
  uguale(await t.p.getByRole('option', { selected: true }).innerText().then((x) => x.split('\n')[0]), '17:30', 'l’elenco si apre sulla scelta')
  await t.p.keyboard.press('Tab')
  await t.p.keyboard.press('Tab')
  await t.p.getByRole('option', { selected: true }).focus()
  await t.p.keyboard.press('ArrowDown')
  await t.p.keyboard.press('Enter')
  await t.p.waitForTimeout(400)
  uguale(await fascia(t), '16:00-18:00', 'con le frecce e Invio')
})

prova('ora: con il mouse la ruota si trascina', async (t) => {
  await apriProva(t, 'ruote')
  await t.tocca(/^Dalle/)
  const r = await t.p.getByRole('spinbutton', { name: 'Dalle, ora' }).boundingBox()
  await t.p.mouse.move(r.x + 40, r.y + 160)
  await t.p.mouse.down()
  await t.p.mouse.move(r.x + 40, r.y + 100, { steps: 5 })
  await t.p.mouse.move(r.x + 40, r.y + 70, { steps: 5 })
  await t.p.mouse.up()
  await t.p.waitForTimeout(400)
  uguale(await valore(t, 'Dalle, ora'), '11', 'due righe più giù')
})

/* Accessibilità */

const schermate = {
  assenze: '', ferie: '?caso=03', permesso: '?caso=10', oltre: '?caso=01', sovrapposte: '?caso=07', respinta: '?caso=16',
  annulla: '?caso=13', saldo: '?caso=02', storico: '#/storico', primo: '?caso=20',
}
for (const [nome, dove] of Object.entries(schermate))
  prova(`axe: ${nome}`, async (t) => {
    await t.apri(dove)
    await controlla(t)
  })

async function controlla(t) {
  const { violations } = await new AxeBuilder({ page: t.p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  if (violations.length)
    throw new Error(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '')).slice(0, 3).join(' ; ')}`).join('\n'))
}

prova('axe: fogli aperti', async (t) => {
  await t.apri('?caso=10')
  await t.tocca(/^Giorno/)
  await controlla(t)
  await t.tocca('Chiudi')
  await t.tocca(/^Dalle/)
  await controlla(t)
})

for (const quale of Object.keys(PROVE))
  prova(`axe e testo 200%: scelta dell’ora, ${quale}`, async (t) => {
    await apriProva(t, quale)
    await t.tocca(/^Dalle/)
    await controlla(t)
    await t.p.goBack()
    await t.p.waitForTimeout(400)
    await t.hr(() => t.tocca('200%', 'radio'))
    await t.tocca(/^Dalle/)
    await t.p.waitForTimeout(300)
    await t.foto(`200-ora-${quale}`)
    const tagliati = await t.p.getByRole('dialog').evaluate((d) =>
      [...d.querySelectorAll('*')].filter((e) => !e.childElementCount && e.textContent.trim() && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.textContent),
    )
    uguale(tagliati.join(' | '), '', 'testo fuori dallo schermo')
  })

for (const [nome, dove] of Object.entries(schermate))
  prova(`testo 200%: ${nome}`, async (t) => {
    await t.apri(dove)
    await t.hr(() => t.tocca('200%', 'radio'))
    await t.p.waitForTimeout(300)
    await t.foto(`200-${nome}`)
    // Niente scorrimento in orizzontale e nessun testo tagliato (WCAG 1.4.4, 1.4.10).
    const fuori = await t.p.evaluate(() => {
      const largo = document.documentElement.clientWidth
      return [...document.querySelectorAll('main *, main ~ div *')]
        .filter((e) => e.childElementCount === 0 && e.textContent.trim() && !e.closest('.sr-only, [aria-hidden=true]'))
        .filter((e) => {
          const r = e.getBoundingClientRect()
          return r.width && (r.right > largo + 1 || r.left < -1)
        })
        .map((e) => e.textContent.slice(0, 40))
    })
    uguale(fuori.join(' | '), '', 'testo fuori dallo schermo')
    uguale(await t.p.evaluate(() => document.scrollingElement.scrollWidth > document.documentElement.clientWidth), false, 'scorrimento orizzontale')
  })

// Ogni prova ha il suo contesto e il suo localStorage: si possono eseguire quattro alla volta.
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let una = elenco.shift(); una; una = elenco.shift()) await esegui(una)
  }),
)
await browser.close()
console.log(`\n${riusciti} riuscite, ${falliti} non riuscite`)
process.exit(falliti ? 1 : 0)
