import { Racconto } from './Racconto'
import { SimulaHR } from './SimulaHR'

/** Su un computer: il racconto, il telefono, l’HR. Il telefono è l’app vera dentro una cornice. */
export function Vetrina() {
  return (
    <div className="vetrina">
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="dati dati-xl">Ferie e permessi</h1>
          <p className="pt-3 text-base">Giulia Conti, dipendente di un’azienda di 20 persone. Martedì 22 dicembre 2026.</p>
        </div>
        <Racconto />
      </header>

      <main className="telefono">
        <h2 className="sr-only">Il telefono di Giulia</h2>
        <iframe title="App dipendenti di Jet HR, telefono di Giulia" src="?vista=app" />
      </main>

      <aside aria-labelledby="simula" className="pannello">
        <h2 id="simula" className="dati dati-lg pb-5">
          Simula HR
        </h2>
        <SimulaHR />
      </aside>
    </div>
  )
}
