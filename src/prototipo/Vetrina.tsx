import { Materiali } from './Materiali'
import { Racconto } from './Racconto'
import { SimulaHR } from './SimulaHR'

/**
 * Su un computer: il percorso, il telefono, e a destra i materiali con la parte dell’HR.
 * Niente barra in alto, l’altezza della finestra è del telefono: è l’app vera dentro una cornice.
 */
export function Vetrina() {
  return (
    <main className="vetrina">
      <header className="intestazione">
        <h1 className="dati dati-md">Ferie e permessi</h1>
        <p className="text-sm text-muted">Prototipo per la design challenge di Jet HR</p>
      </header>

      <Racconto />

      <section aria-labelledby="telefono" className="telefono">
        <h2 id="telefono" className="sr-only">
          Il telefono di Giulia
        </h2>
        <iframe title="App dipendenti di Jet HR, telefono di Giulia" src="?vista=app" />
      </section>

      <div className="lato">
        <Materiali />
        <section aria-labelledby="simula" className="pannello">
          <h2 id="simula" className="dati dati-sm">
            Simula HR
          </h2>
          <p className="pt-1 pb-3 text-sm">Approva o respingi al posto dell’HR. Il telefono si aggiorna.</p>
          <SimulaHR />
        </section>
      </div>
    </main>
  )
}
