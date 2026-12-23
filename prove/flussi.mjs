/**
 * Prova dei flussi nel browser vero: i sei compiti del piano di test, gli edge case, il percorso
 * guidato con i materiali, Indietro, il testo al 200% e un controllo automatico di accessibilità.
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
  // Il primo caricamento dal server di sviluppo può essere lento: non è quello che si prova.
  p.setDefaultNavigationTimeout(15000)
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
    /** Connessione, testo e data stanno nel riquadro chiuso di Simula HR. */
    condizioni: (scelta) =>
      t.hr(async () => {
        await t.tocca(/^Data, rete e testo/)
        await t.tocca(scelta, 'radio')
      }),
    /** Scorre la ruota come un dito: si muove e poi si ferma dove capita. */
    scorri: async (righe) => {
      await p.getByRole('spinbutton').evaluate((e, n) => (e.scrollTop += n * e.firstElementChild.offsetHeight + 7), righe)
      await p.waitForTimeout(500)
    },
    ruota: () => p.getByRole('spinbutton').evaluate((e) => `${e.getAttribute('aria-label')} ${e.getAttribute('aria-valuetext')}`),
    /** Passa da Dalle ad Alle, o il contrario, dentro il foglio. */
    estremo: async (quale) => {
      await p.getByRole('dialog').getByText(quale, { exact: true }).tap()
      await p.waitForTimeout(300)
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
  await t.vede('di cui 4 già chiesti')
  await t.tocca(/^Ferie restanti 16,5/, 'link')
  await t.vede('Saldo ferie')
  await t.vede('Come cambierà il saldo')
  await t.vede('saldo 12,5')
  await t.vede('−17,5')
  await t.p.goBack()
  await t.vede('Saldo di oggi')
})

prova('saldo: su un telefono stretto titolo e numero restano su una riga', async (t) => {
  await t.apri('?vista=app#/assenze')
  for (const width of [360, 375, 390]) {
    await t.p.setViewportSize({ width, height: 740 })
    await t.p.waitForTimeout(150)
    const alti = await t.p.getByRole('link', { name: / restanti / }).evaluateAll((e) => e.map((x) => x.offsetHeight))
    uguale(alti.length, 2, 'riquadri')
    uguale(alti.every((h) => h <= 136), true, `larghezza ${width}, alti ${alti}`)
  }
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
  await t.vede('di cui 8,5 già chiesti')
})

prova('compito 3: permesso 14 gennaio dalle 14', async (t) => {
  await t.apri()
  await t.tocca('Nuova richiesta')
  await t.tocca(/^Permesso/)
  await t.tocca(/^Giorno/)
  await t.mese(1)
  await t.tocca(/14 gennaio 2027/)
  await t.tocca(/^Dalle/)
  await t.scorri(8)
  uguale(await t.ruota(), 'Dalle 14:00', 'otto mezz’ore dopo le 9:00, senza la pausa')
  await t.estremo('Alle')
  uguale(await t.ruota(), 'Alle 15:00', 'la fine propone un’ora dopo')
  await t.p.getByRole('spinbutton').press('End')
  await t.p.waitForTimeout(300)
  await t.foto('s04-orario')
  await t.tocca('Conferma')
  uguale((await t.riepilogo()).replace(/\n+/g, ' '), '4 h di permesso, restano 21 h 30 min Al 14 gennaio avrai 25 h 30 min.', 'riepilogo')
  await t.foto('s04')
  // Spostando l’inizio la durata resta, finché c’è posto prima delle 18:00.
  await t.tocca(/^Dalle/)
  await t.scorri(2)
  await t.vede('3 h di permesso, restano 22 h 30 min')
  await t.tocca('Conferma')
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
    await t.tocca('Respingi')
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
  uguale(await t.ruota(), 'Alle 11:00', 'si apre sull’orario già scelto')
  await t.p.getByRole('dialog').getByText('12:00', { exact: true }).tap()
  await t.p.waitForTimeout(300)
  await t.tocca('Conferma')
  await t.tocca('Invia richiesta')
  await t.tocca('Torna ad Assenze')
  await t.vede('9:00-12:00, 3 h')
  await t.vede('di cui 3 h già chieste')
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
  await t.condizioni('Buona')
  await t.tocca(/^Ferie, 15-19 febbraio/, 'link')
  await t.tocca('Invia richiesta')
  await t.vede('Richiesta inviata')
  await t.tocca('Torna ad Assenze')
  await t.nonVede('da inviare')
})

prova('EC 18: senza rete il telefono non sa ancora la risposta dell’HR', async (t) => {
  await t.apri()
  await t.hr(async () => {
    await t.tocca(/^Data, rete e testo/)
    await t.tocca('Assente', 'radio')
    await t.tocca('Approva')
  })
  await t.p.getByRole('link', { name: /Permesso, 8 gennaio.*In attesa/ }).waitFor()
  await t.condizioni('Buona')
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

prova('EC 23: la X del messaggio si vede e lo chiude', async (t) => {
  await t.apri()
  await chiediFebbraio(t)
  await t.tocca('Annulla')
  await t.vede('Richiesta non inviata')
  uguale(await t.p.locator('.toast__close-button').evaluate((e) => getComputedStyle(e).opacity), 1, 'X visibile')
  await t.tocca('Chiudi')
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
  await t.condizioni('Errore')
  await t.vede('Non riusciamo ad aggiornare le richieste')
  await t.foto('s01-errore')
  await t.tocca('Riprova')
  await t.vede('Non riusciamo ad aggiornare le richieste')
})

prova('S07: filtri, elenco vuoto, ritorno dal dettaglio', async (t) => {
  await t.apri('#/storico')
  await t.foto('s07')
  await t.tocca('Filtra per stato')
  // Si tocca tutto il riquadro, anche lontano dalla casella e dal testo.
  const voce = await t.p.getByRole('dialog').locator('.checkbox__content').nth(2).boundingBox()
  uguale(voce.width > 340 && voce.height >= 48, true, `area di tocco ${voce.width} x ${voce.height}`)
  await t.p.touchscreen.tap(voce.x + voce.width / 2, voce.y + 4)
  await t.p.waitForTimeout(200)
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

prova('S07: filtro per anno, dal più recente al primo anno con richieste', async (t) => {
  await t.apri('#/storico')
  await t.tocca('Filtra per anno')
  const anni = (await t.p.getByRole('dialog').locator('.checkbox').allInnerTexts()).map((x) => x.trim())
  uguale(anni.join(' '), '2027 2026 2025 2024 2023', 'anni')
  await t.foto('s07-anno')
  await t.spunta('2024')
  await t.tocca('Mostra 13 richieste')
  await t.vede('Dicembre 2024')
  uguale(await t.p.getByRole('heading', { name: 'Dicembre 2025' }).count(), 0, 'altri anni nascosti')
  await t.foto('s07-anno-2024')
  await t.tocca('Filtra per stato')
  await t.spunta('Respinta')
  await t.tocca('Mostra 0 richieste')
  await t.vede('Nessuna richiesta respinta nel 2024')
  await t.apri('#/saldo/ferie')
  await t.vede('16,5')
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

/* Scelta del giorno e dell’orario */

prova('giorno: cambiando mese il foglio non cambia altezza e le frecce restano ferme', async (t) => {
  await t.apri('?caso=10')
  await t.tocca(/^Giorno/)
  const misura = async () => {
    const [foglio, testata] = await Promise.all([t.p.getByRole('dialog').boundingBox(), t.p.locator('.calendar__header').boundingBox()])
    return [foglio.height, testata.y]
  }
  const gennaio = await misura()
  for (let i = 0; i < 8; i++) {
    await t.p.locator('.calendar__nav-button[slot=next]').tap()
    await t.p.waitForTimeout(100)
    const [alto, y] = await misura()
    uguale(Math.abs(alto - gennaio[0]) < 1 && Math.abs(y - gennaio[1]) < 1, true, `foglio alto ${alto} e frecce a ${y} dopo ${i + 1} mesi, prima ${gennaio}`)
  }
})

const fascia = async (t) => (await t.p.getByRole('region', { name: 'La tua giornata' }).innerText()).split('\n')[1]

prova('giorno: oggi è il giorno del prototipo, non quello del computer', async (t) => {
  const segnato = () => t.p.locator('[data-today]').evaluateAll((e) => e.map((x) => x.getAttribute('aria-label') ?? x.querySelector('[aria-label]')?.getAttribute('aria-label')).join())
  await t.apri('#/richiesta/ferie')
  uguale(await segnato(), 'Oggi, martedì 22 dicembre 2026', 'giorno segnato')
  await t.apri('#/richiesta/permesso')
  await t.tocca(/^Giorno/)
  uguale(await segnato(), 'Oggi, martedì 22 dicembre 2026', 'giorno segnato nel foglio')
})

prova('orario: la ruota ha solo orari possibili e chiudere non cambia niente', async (t) => {
  await t.apri('?caso=10')
  await t.tocca(/^Dalle/)
  const orari = await t.p.getByRole('spinbutton').evaluate((e) => [...e.children].map((x) => x.textContent))
  uguale(orari.length, 16, 'mezz’ore di lavoro in un giorno')
  uguale(orari.filter((x) => x.startsWith('13')).length, 0, 'orari dentro la pausa')
  const prima = await fascia(t)
  await t.scorri(3)
  await t.p.goBack()
  await t.p.waitForTimeout(400)
  uguale(await fascia(t), prima, 'orario dopo aver chiuso')
})

prova('orario: solo tastiera', async (t) => {
  await t.apri('?caso=10')
  await t.tocca(/^Dalle/)
  const ruota = t.p.getByRole('spinbutton')
  await ruota.press('Home')
  for (let i = 0; i < 3; i++) await ruota.press('ArrowDown')
  uguale(await t.ruota(), 'Dalle 10:30', 'tre frecce dopo l’inizio')
  await t.p.getByRole('radio', { name: /^Dalle/ }).press('ArrowRight')
  await ruota.press('End')
  uguale(await t.ruota(), 'Alle 18:00', 'fine della giornata')
  await t.p.getByRole('button', { name: 'Conferma' }).press('Enter')
  await t.p.waitForTimeout(400)
  uguale(await fascia(t), '10:30-18:00', 'orario scelto')
})

prova('orario: con il mouse la ruota si trascina', async (t) => {
  await t.apri('?caso=10')
  await t.tocca(/^Dalle/)
  await t.p.getByRole('spinbutton').press('Home')
  await t.p.waitForTimeout(300)
  const r = await t.p.getByRole('spinbutton').boundingBox()
  await t.p.mouse.move(r.x + 40, r.y + 160)
  await t.p.mouse.down()
  await t.p.mouse.move(r.x + 40, r.y + 100, { steps: 5 })
  await t.p.mouse.move(r.x + 40, r.y + 70, { steps: 5 })
  await t.p.mouse.up()
  await t.p.waitForTimeout(400)
  uguale(await t.ruota(), 'Dalle 10:00', 'due righe più giù')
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

prova('testo 200%: scelta dell’orario', async (t) => {
  await t.apri('?caso=10')
  await t.condizioni('200%')
  await t.tocca(/^Dalle/)
  await t.p.waitForTimeout(300)
  await t.foto('200-orario')
  const tagliati = await t.p.getByRole('dialog').evaluate((d) =>
    [...d.querySelectorAll('*')].filter((e) => !e.childElementCount && e.textContent.trim() && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.textContent),
  )
  uguale(tagliati.join(' | '), '', 'testo fuori dallo schermo')
})

// La pagina intorno al telefono, su un computer.
const computer = { viewport: { width: 1440, height: 800 }, isMobile: false, hasTouch: false }
const premi = async (t, nome) => {
  await t.p.getByRole('button', { name: nome }).first().click()
  await t.p.waitForTimeout(700)
}

prova('percorso: ogni passo prepara il telefono', async (t) => {
  await t.apri()
  const telefono = t.p.frameLocator('iframe')
  const mostra = (testo) => telefono.getByText(testo).first().waitFor()
  const riga = (nome) => telefono.getByRole('link', { name: nome }).waitFor()
  const avanti = async (passo) => {
    await premi(t, 'Passo successivo')
    uguale(await t.p.locator('[aria-current=step]').innerText(), passo, 'passo attivo')
  }
  await mostra('di cui 4 già chiesti')
  await avanti('2\nChiedere le ferie')
  await avanti('3\nChiedere un permesso')
  await riga(/^Ferie, 15-19 febbraio.*In attesa/)
  await avanti('4\nChiedere più giorni del saldo')
  await mostra('19 giorni lavorativi, 1,5 oltre il saldo')
  await avanti('5\nLa risposta dell’HR')
  await riga(/^Permesso, 14 gennaio.*In attesa/)
  await premi(t, 'Approva')
  await mostra('Ferie approvate')
  await avanti('6\nCambiare idea')
  await riga(/^Ferie, 15-19 febbraio.*Approvata/)
  await riga(/^Permesso, 8 gennaio.*In attesa/)
  await avanti('7\nRitrovare una richiesta')
  await telefono.getByRole('heading', { name: 'Storico' }).waitFor()
  await avanti('8\nEdge case')
  await premi(t, 'Date e orari')
  await premi(t, /Date già richieste/)
  await mostra('Dal 28 al 31 dicembre hai ferie approvate. Scegli date che non le includono.')
  await t.vede('Giorni non selezionabili. Se l’intervallo li attraversa, l’errore dice quali.')
  await controlla(t)
  // Si può tornare a un passo qualsiasi: il telefono riparte da lì.
  await premi(t, 'Chiedere le ferie')
  await mostra('di cui 4 già chiesti')
  uguale(await telefono.getByText('Ferie, 15-19 febbraio').count(), 0, 'richieste dei passi dopo')
}, computer)

prova('percorso: il passo e il caso aperti si richiudono senza toccare il telefono', async (t) => {
  await t.apri('?passo=ferie')
  const telefono = t.p.frameLocator('iframe')
  const attivo = t.p.locator('[aria-current=step]')
  const aperto = async (elemento, atteso) => uguale(await elemento.getAttribute('aria-expanded'), String(atteso), 'aperto')
  await telefono.getByRole('button', { name: 'Nuova richiesta' }).click()
  await telefono.getByText('Ferie', { exact: true }).last().click()
  const modulo = telefono.getByRole('heading', { name: 'Richiesta ferie' })
  await modulo.waitFor()
  await aperto(attivo, true)
  await attivo.click()
  await aperto(attivo, false)
  await attivo.click()
  await aperto(attivo, true)
  await modulo.waitFor()
  await premi(t, 'Passo successivo')
  await aperto(attivo, true)
  await t.apri('?caso=07')
  const caso = t.p.locator('[aria-current=true]')
  await caso.click()
  await aperto(caso, false)
  await telefono.getByText('Dal 28 al 31 dicembre hai ferie approvate.').first().waitFor()
}, computer)

prova('percorso: link diretto a un passo e a un caso', async (t) => {
  await t.apri('?passo=storico')
  await t.p.frameLocator('iframe').getByRole('heading', { name: 'Storico' }).waitFor()
  await t.apri('?caso=07')
  await t.vede('Giorni non selezionabili. Se l’intervallo li attraversa, l’errore dice quali.')
}, computer)

prova('percorso: axe', async (t) => {
  await t.apri()
  await premi(t, /^Data, rete e testo/)
  await controlla(t)
}, computer)

const MATERIALI = ['Presentazione', 'Schermate', 'Library', 'Ricerca e flussi', 'Codice']
const inUnaNuovaScheda = async (dentro) => {
  for (const nome of MATERIALI) {
    const link = dentro.getByRole('link', { name: new RegExp(`^${nome}.*si apre in una nuova scheda$`) })
    uguale(await link.getAttribute('target'), '_blank', nome)
    uguale(/^https:\/\/(www\.figma|github)\.com\//.test(await link.getAttribute('href')), true, `indirizzo di ${nome}`)
  }
  uguale(await dentro.getByRole('link').count(), MATERIALI.length, 'numero di link')
}

prova('materiali: su un portatile stanno nella finestra, con gli otto passi e tutto il telefono', async (t) => {
  await t.apri()
  await inUnaNuovaScheda(t.p.getByRole('navigation', { name: 'Materiali' }))
  const fine = (cosa) => t.p.locator(cosa).evaluate((e) => e.getBoundingClientRect().bottom)
  uguale((await fine('.materiali')) <= 756 && (await fine('.telefono')) <= 756, true, 'materiali e telefono')
  for (let i = 0; i < 7; i++) {
    const giu = await fine('.percorso')
    uguale(giu <= 756, true, `passo ${i + 1}, fine a ${giu}`)
    await premi(t, 'Passo successivo')
  }
}, { ...computer, viewport: { width: 1440, height: 756 } })

prova('materiali: la pagina non esce dalla finestra a nessuna larghezza', async (t) => {
  await t.apri()
  for (const width of [760, 1024, 1119, 1120, 1280, 1920]) {
    await t.p.setViewportSize({ width, height: 800 })
    await t.p.waitForTimeout(150)
    uguale(await t.p.evaluate(() => document.documentElement.scrollWidth), width, `larghezza ${width}`)
  }
}, computer)

prova('telefono: in una finestra bassa si riduce tutto insieme, con le stesse righe', async (t) => {
  await t.apri()
  const app = () => t.p.locator('iframe').evaluate((e) => [e.contentWindow.innerWidth, e.contentWindow.innerHeight].join('x'))
  const alto = () => t.p.locator('.telefono').evaluate((e) => Math.round(e.getBoundingClientRect().height))
  for (const [height, dentro, fuori] of [[1000, '393x852', 872], [820, '393x752', 772], [756, '393x740', 724], [640, '393x740', 608]]) {
    await t.p.setViewportSize({ width: 1440, height })
    await t.p.waitForTimeout(150)
    uguale(await app(), dentro, `app in una finestra di ${height}`)
    uguale(await alto(), fuori, `telefono in una finestra di ${height}`)
  }
  // Con il mouse vero: dentro un riquadro ridotto Playwright sbaglia il punto da premere.
  const punto = await t.p.locator('iframe').evaluate((e) => {
    const bordo = e.getBoundingClientRect()
    const scala = bordo.width / e.offsetWidth
    const b = e.contentDocument.querySelector('.button--primary').getBoundingClientRect()
    return [bordo.x + (e.clientLeft + b.x + b.width / 2) * scala, bordo.y + (e.clientTop + b.y + b.height / 2) * scala]
  })
  await t.p.mouse.click(...punto)
  await t.p.frameLocator('iframe').getByRole('dialog').getByText('di cui 4 già chiesti').waitFor()
}, computer)

prova('materiali: su un telefono si aprono dalla barra, insieme al percorso', async (t) => {
  await t.apri()
  await t.tocca('Guida e materiali')
  const foglio = t.p.getByRole('dialog', { name: 'Guida e materiali' })
  await inUnaNuovaScheda(foglio)
  await t.tocca('Chiedere più giorni del saldo')
  await controlla(t)
  await t.tocca('Prova questo passo')
  await foglio.waitFor({ state: 'detached' })
  await t.vede('19 giorni lavorativi, 1,5 oltre il saldo')
  // Gli edge case si aprono dall’ultimo passo.
  await t.tocca('Guida e materiali')
  await t.tocca('Edge case')
  await t.tocca('Date e orari')
  await t.tocca(/Date già richieste/)
  await foglio.waitFor({ state: 'detached' })
  await t.vede('Dal 28 al 31 dicembre hai ferie approvate.')
})

// Effetto al tocco: ogni elemento reagisce alla pressione e solo a quella, senza cambiare misura.
const conIlMouse = { isMobile: false, hasTouch: false }
const apriFoglio = (nome) => (t) => t.p.getByRole('button', { name: nome }).first().click()
const conEffetto = {
  S01: ['#/assenze'],
  S02: ['#/assenze', apriFoglio('Nuova richiesta')],
  S03: ['#/richiesta/ferie'],
  S04: ['#/richiesta/permesso'],
  'S04 giorno': ['#/richiesta/permesso', apriFoglio(/^Giorno/)],
  'S04 ora': ['#/richiesta/permesso', apriFoglio(/^Dalle/)],
  S06: ['#/assenze', (t) => t.p.locator('main li a').nth(1).click()],
  S07: ['#/storico'],
  'S07 filtro': ['#/storico', apriFoglio('Filtra per anno')],
}
for (const [nome, [dove, prepara]] of Object.entries(conEffetto))
  prova(`effetto: ${nome}`, async (t) => {
    const { p } = t
    await t.apri(`?vista=app${dove}`)
    await prepara?.(t)
    await p.waitForTimeout(500)
    const foglio = p.getByRole('dialog')
    const dentro = (await foglio.count()) ? foglio : p.locator('body')

    // Le voci di un elenco lasciano lo stesso margine su ogni lato, e il raggio segue quello del riquadro.
    const sbilanciate = await dentro.locator('.lista').evaluateAll((liste) =>
      liste.flatMap((lista) => {
        const l = lista.getBoundingClientRect()
        const voci = [...lista.querySelectorAll('.tocco')]
        const raggio = parseFloat(getComputedStyle(lista).borderRadius)
        const margini = voci.flatMap((v) => [v.getBoundingClientRect().left - l.left, l.right - v.getBoundingClientRect().right])
        margini.push(voci[0].getBoundingClientRect().top - l.top, l.bottom - voci.at(-1).getBoundingClientRect().bottom)
        const giusti = margini.every((m) => Math.abs(m - margini[0]) < 0.6)
        const concentrici = voci.every((v) => parseFloat(getComputedStyle(v).borderRadius) === raggio - Math.round(margini[0]))
        return giusti && concentrici ? [] : [margini.map((m) => m.toFixed(1)).join('/')]
      }),
    )
    uguale(sbilanciate.join(' | '), '', 'margini dell’effetto')

    const elementi = await dentro
      .locator('a[href], button:not(:disabled), .checkbox, .calendar__cell:not([data-disabled]), .range-calendar__cell:not([data-disabled])')
      .all()
    const fermi = []
    let giorni = 0
    for (const e of elementi) {
      const { nome: chi, giorno, salta } = await e.evaluate((x) => ({
        nome: (x.getAttribute('aria-label') ?? x.textContent).slice(0, 40),
        giorno: x.className.includes('calendar__cell'),
        salta: !!x.closest('.sr-only, [data-outside-month]') || x.hasAttribute('data-selected') || !x.checkVisibility(),
      }))
      // Dei giorni ne bastano tre: sono tutti lo stesso componente.
      if (salta || (giorno && ++giorni > 3)) continue
      await p.mouse.move(1, 1)
      await e.scrollIntoViewIfNeeded()
      const r = await e.boundingBox()
      if (!r || r.width < 8) continue
      const scatta = async (pausa = 60) => {
        await p.waitForTimeout(pausa)
        return (await p.screenshot({ clip: r })).toString('base64')
      }
      const riposo = await scatta(320)
      await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
      const sopra = await scatta()
      await p.mouse.down()
      const premuto = await scatta()
      const misura = await e.boundingBox()
      await p.mouse.move(1, 1)
      await p.mouse.up()
      if (sopra !== riposo) fermi.push(`${chi}: cambia con il puntatore`)
      if (premuto === sopra) fermi.push(`${chi}: niente alla pressione`)
      if (['x', 'y', 'width', 'height'].some((k) => Math.abs(misura[k] - r[k]) > 0.1)) fermi.push(`${chi}: cambia misura`)
    }
    uguale(fermi.join(' | '), '', 'effetti sbagliati')
  }, conIlMouse)

prova('effetto: con il dito, anche con un tocco veloce', async (t) => {
  await t.apri('?vista=app#/assenze')
  const dito = await t.p.context().newCDPSession(t.p)
  const tocco = (type, r) =>
    dito.send('Input.dispatchTouchEvent', { type, touchPoints: r ? [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }] : [] })
  const sfondo = (e) => e.evaluate((x) => getComputedStyle(x).backgroundColor)

  const riga = t.p.locator('main li a').first()
  const spenta = await sfondo(riga)
  await tocco('touchStart', await riga.boundingBox())
  await t.p.waitForTimeout(200)
  uguale(await sfondo(riga), 'rgb(230, 235, 228)', 'riga premuta')
  await tocco('touchCancel')
  await t.p.waitForTimeout(400)
  uguale(await sfondo(riga), spenta, 'riga lasciata')

  // Il colore sfuma dopo il tocco: chi tocca in fretta lo vede lo stesso.
  await t.tocca('Nuova richiesta')
  await t.tocca(/^Ferie/)
  const freccia = t.p.locator('.range-calendar__nav-button').last()
  const r = await freccia.boundingBox()
  await tocco('touchStart', r)
  await tocco('touchEnd')
  const subito = await sfondo(freccia)
  await t.p.waitForTimeout(400)
  if (subito === (await sfondo(freccia))) throw new Error('il tocco veloce non si vede')
})

for (const [nome, dove] of Object.entries(schermate))
  prova(`testo 200%: ${nome}`, async (t) => {
    await t.apri(dove)
    await t.condizioni('200%')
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
