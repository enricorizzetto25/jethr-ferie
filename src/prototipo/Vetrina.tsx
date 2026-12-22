import { SimulaHR } from './SimulaHR'

/** Compiti del piano di test (Figma, pagina 01, PR4): stesse parole, così chi guarda prova quello che proverei con gli utenti. */
const COMPITI = [
  'Quanti giorni di ferie puoi ancora chiedere?',
  'Chiedi ferie dal 15 al 19 febbraio. Il venerdì lavori al pomeriggio.',
  'Il 14 gennaio devi uscire alle 14. Chiedi il permesso.',
  'Ti servono più giorni di quelli che hai. Cosa fai?',
  'L’HR ha risposto. Cosa ha deciso e perché?',
  'Hai cambiato idea: annulla.',
]

/** Su un computer: i compiti, il telefono, l’HR. Il telefono è l’app vera dentro una cornice. */
export function Vetrina() {
  return (
    <div className="vetrina">
      <header className="flex flex-col gap-4">
        <div>
          <p className="text-sm text-muted">Design challenge Jet HR, prototipo</p>
          <h1 className="dati dati-lg pt-2">Chiedere ferie e permessi</h1>
        </div>
        <p className="text-base">
          Sei Giulia Conti, dipendente di un’azienda di 20 persone. È martedì 22 dicembre 2026 e apri l’app dal telefono.
        </p>
        <section className="flex flex-col gap-3 pt-4">
          <h2 className="text-base font-medium">Prova questi compiti</h2>
          <ol className="flex flex-col gap-3">
            {COMPITI.map((c, i) => (
              <li key={c} className="flex gap-3 text-sm">
                <span aria-hidden className="dati dati-sm w-5 shrink-0">
                  {i + 1}
                </span>
                {c}
              </li>
            ))}
          </ol>
        </section>
        <p className="pt-4 text-sm text-muted">
          Dati e risposte sono finti e restano nel tuo browser. A destra fai la parte dell’HR: approva, respingi, togli la rete, sposta la data.
        </p>
      </header>

      <main className="telefono">
        <h2 className="sr-only">Il telefono di Giulia</h2>
        <iframe title="App dipendenti di Jet HR, telefono di Giulia" src="?vista=app" />
      </main>

      <aside aria-labelledby="simula" className="pannello">
        <h2 id="simula" className="dati dati-sm pb-5">
          Simula HR
        </h2>
        <SimulaHR />
      </aside>
    </div>
  )
}
