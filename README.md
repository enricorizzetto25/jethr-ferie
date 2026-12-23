# Ferie e permessi, prototipo

Prototipo interattivo per la design challenge di Jet HR: un dipendente chiede ferie e permessi dall'app, vede i saldi, segue lo stato delle richieste e ritrova quelle passate.

È un prototipo per provare l'esperienza, non codice di produzione. Dati, date e risposte dell'HR sono finti e restano nel browser.

## Provarlo

Online: **https://jethr-ferie-t6pp.vercel.app/**

| Dove | Cosa vedi |
|---|---|
| Computer | Il telefono di Giulia al centro, il racconto in otto passi a sinistra, **Simula HR** a destra |
| Telefono | L'app a schermo intero. **Simula HR** si apre dalla barra in alto |

Ogni passo dice cosa fare sul telefono e quale scelta spiega, e prepara i dati come se i precedenti fossero già stati fatti. L'ultimo apre 20 casi limite, con la soluzione di ognuno. Un passo o un caso si aprono anche con un link: `?passo=risposta`, `?caso=07`.

Con **Simula HR** approvi o respingi. In «Data, rete e testo» sposti la data, cambi la connessione e ingrandisci il testo.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # sito statico in dist/
npm run build:file   # un solo HTML in dist-file/, si apre con un doppio clic
npm test             # regole su saldi, giorni e orari
npm run prova        # flussi, edge case e accessibilità in Chrome, con npm run dev attivo
```

## Il problema

Chi chiede ferie ha tre domande: quanti giorni ho, quanti me ne restano se li chiedo, mi hanno risposto. Quando l'app non risponde, la domanda arriva all'HR. In un'azienda di 20 persone l'HR spesso fa anche altro, e ogni domanda è un'interruzione.

Le scelte che ne derivano:

- **Il conto è nella richiesta, non altrove.** Mentre scegli le date leggi «4,5 giorni lavorativi, ne restano 13», calcolati sul saldo che avrai quel giorno.
- **Una schermata sola, senza passo di conferma.** Il riepilogo resta sopra il pulsante di invio, e una richiesta in attesa si annulla subito.
- **Oltre il saldo l'app avvisa e non blocca.** Decide l'HR, che vede lo stesso conto.
- **Gli errori si evitano prima.** Weekend, festivi e giorni già richiesti non si possono scegliere.

## Assunzioni

Il brief lascia aperti alcuni punti. Li ho chiusi così, con valori facili da cambiare nel codice.

| Assunzione | Rischio | Dove si cambia |
|---|---|---|
| Oltre il saldo si può chiedere, decide l'HR | Alto | `src/dominio/esito.ts` |
| Approva una persona sola | Alto | `src/dominio/richieste.ts` |
| Orario 9:00-18:00, pausa 13:00-14:00, giornata di 8 ore | Medio | `src/dominio/orario.ts` |
| Le ferie maturano il 1° del mese | Medio | `src/dominio/saldi.ts` |
| Si contano i giorni lavorativi, con i festivi nazionali | Medio | `src/dominio/calendario.ts` |

L'elenco completo, con il modo di verificarle, è nel file Figma, pagina 01 Razionale.

## Edge case

I codici EC sono quelli del file Figma, pagina 05. Nel prototipo se ne possono aprire 18 su 24, più due nati costruendolo.

Tre regole che nei disegni non c'erano:

1. **Un tocco vale già un giorno.** Per un giorno solo non serve toccarlo due volte.
2. **Una richiesta può lasciarne scoperta un'altra.** Se hai già chiesto ferie a febbraio e ne chiedi altre a gennaio, il riepilogo avvisa che a febbraio andresti oltre il saldo (EC 25).
3. **L'HR può rispondere mentre modifichi.** L'invio si blocca e il messaggio spiega cosa fare.

## Accessibilità

Obiettivo WCAG 2.2 AA. Verificato con prove automatiche: contrasti e nomi accessibili (axe), testo al 200% senza scorrimento orizzontale (1.4.4, 1.4.10), scelta delle date da tastiera (2.1.1), stato mai affidato al solo colore (1.4.1). Aree di tocco di 44 px. La ruota degli orari non chiede per forza di scorrere: si può toccare un orario vicino o usare le frecce (2.5.7).

## Com'è fatto

React, TypeScript, Vite e [HeroUI](https://heroui.com). HeroUI ha già la libreria di codice insieme al kit Figma: componenti e schermate hanno gli stessi nomi nei due posti, e il passaggio agli sviluppatori parte da lì.

```
src/dominio/      regole: calendario, orario, saldi, stati, testi
src/stato/        dati nel browser, percorsi e tasto Indietro
src/componenti/   StatusChip, BalanceCard, RequestRow, Timeline, TimeWheel…
src/schermate/    S01 Assenze … S08 Dettaglio saldo
src/prototipo/    racconto, Simula HR, casi pronti
src/stili/        colori e caratteri del file Figma
prove/            prove dei flussi nel browser
```

L'app è per il telefono, quindi i componenti rispondono solo al tocco: gli stati hover di HeroUI si tolgono in `vite.config.ts`. L'effetto segue una regola sola, scritta in cima a `src/stili/componenti.css`: chi ha un riquadro lo riempie tutto, una voce dentro un elenco lascia 4 px su ogni lato con raggio 8 (12 meno 4), un testo senza riquadro ha 8 px ai lati. Cambia il colore, mai la misura.

## Limiti e prossimi passi

Il lato HR è una simulazione: serve a cambiare lo stato delle richieste, non è una proposta di schermata. Le notifiche sono disegnate dentro la pagina, non arrivano dal sistema. I flussi sono verificati con prove automatiche in Chrome, non con VoiceOver, TalkBack e Safari.

Come continuerei:

- interviste a 2-3 HR sulle due assunzioni a rischio alto
- part-time e turni con le ore del contratto, in `src/dominio/orario.ts`
- più approvatori in sequenza, con un passaggio in più nella cronologia della richiesta
- malattia certificata restituita al saldo
