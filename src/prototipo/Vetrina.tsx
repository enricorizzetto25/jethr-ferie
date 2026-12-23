import { BarraMateriali } from './Materiali'
import { Racconto } from './Racconto'
import { SimulaHR } from './SimulaHR'

/** Su un computer: i materiali in alto, poi il percorso, il telefono e l’HR. Il telefono è l’app vera dentro una cornice. */
export function Vetrina() {
  return (
    <>
      <header className="testata">
        <div className="testata__riga">
          <div>
            <h1 className="dati dati-sm">Ferie e permessi</h1>
            <p className="text-xs text-muted">Prototipo per la design challenge di Jet HR</p>
          </div>
          <BarraMateriali />
        </div>
      </header>

      <main className="vetrina">
        <Racconto />

        <section aria-labelledby="telefono" className="telefono">
          <h2 id="telefono" className="sr-only">
            Il telefono di Giulia
          </h2>
          <iframe title="App dipendenti di Jet HR, telefono di Giulia" src="?vista=app" />
        </section>

        <section aria-labelledby="simula" className="pannello">
          <h2 id="simula" className="dati dati-sm flex min-h-11 items-center">
            Simula HR
          </h2>
          <p className="pt-1 pb-3 text-sm">Approva o respingi al posto dell’HR. Il telefono si aggiorna.</p>
          <SimulaHR />
        </section>
      </main>
    </>
  )
}
