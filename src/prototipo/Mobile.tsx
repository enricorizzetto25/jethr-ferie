import { ChevronRight } from '@gravity-ui/icons'
import { Button } from '@heroui/react'
import { useState, type ReactNode } from 'react'
import { Button as Azione, I18nProvider } from 'react-aria-components'
import { App } from '../App'
import { Foglio } from '../componenti/Foglio'
import { riparti, useStato, type IdPasso } from '../stato/negozio'
import { useDrawer } from '../stato/percorso'
import { ElencoMateriali } from './Materiali'
import { Passo } from './Passo'
import { apriPasso, PASSI } from './passi'
import { SimulaHR } from './SimulaHR'

/** Su un telefono: l’app a tutto schermo e, sopra, i due accessi al resto della pagina. */
export function Mobile() {
  const [guida, apriGuida] = useDrawer('guida')
  const [hr, apriHR] = useDrawer('prototipo')
  const s = useStato()
  const attesa = s.richieste.filter((r) => r.stato === 'in-attesa' || r.stato === 'annullamento-richiesto').length
  return (
    <div className="flex h-dvh flex-col">
      <nav aria-label="Prototipo" className="flex shrink-0 justify-between bg-foreground px-1 pt-[env(safe-area-inset-top)] text-white">
        <Accesso apri={() => apriGuida(true)}>Guida e materiali</Accesso>
        <Accesso apri={() => apriHR(true)}>Simula HR, {attesa} in attesa</Accesso>
      </nav>
      <div className="min-h-0 flex-1 [--altezza-app:100%] [--sopra:0px]">
        <App />
      </div>
      <I18nProvider locale="it-IT">
        <Foglio aperto={guida} cambia={apriGuida} titolo="Guida e materiali" descrizione="Prototipo per la design challenge di Jet HR.">
          <Guida />
        </Foglio>
        <Foglio aperto={hr} cambia={apriHR} titolo="Simula HR" descrizione="Approva o respingi al posto dell’HR.">
          <SimulaHR />
        </Foglio>
      </I18nProvider>
    </div>
  )
}

function Accesso({ apri, children }: { apri: () => void; children: ReactNode }) {
  return (
    <Azione onPress={apri} className="fuoco accesso">
      {children}
      <ChevronRight aria-hidden width={14} height={14} />
    </Azione>
  )
}

/**
 * Qui il telefono non è accanto ma sotto il foglio: prima si legge il passo, poi si apre.
 * Aprendolo l’app va alla sua schermata, che prende il posto del foglio.
 */
function Guida() {
  const { passo } = useStato()
  const [aperto, apri] = useState<IdPasso>()
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="materiali" className="flex flex-col gap-3">
        <h3 id="materiali" className="titolo-sezione">
          Materiali
        </h3>
        <ElencoMateriali />
      </section>
      <section aria-labelledby="percorso" className="flex flex-col gap-3">
        <div>
          <h3 id="percorso" className="titolo-sezione">
            Percorso guidato
          </h3>
          <p className="pt-1 text-sm">Sei Giulia, dipendente di un’azienda di 20 persone. È martedì 22 dicembre 2026.</p>
        </div>
        <ol className="flex flex-col gap-1.5">
          {PASSI.map((p) => (
            <Passo key={p.id} passo={p} attivo={p.id === passo} aperto={p.id === aperto} premi={() => apri(p.id === aperto ? undefined : p.id)}>
              {p.scelta && (
                <Button fullWidth onPress={() => apriPasso(p)}>
                  Prova questo passo
                </Button>
              )}
            </Passo>
          ))}
        </ol>
      </section>
      <Button variant="outline" fullWidth onPress={() => riparti()}>
        Ricomincia da capo
      </Button>
    </div>
  )
}
