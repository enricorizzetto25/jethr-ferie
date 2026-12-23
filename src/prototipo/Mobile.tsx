import { ChevronRight } from '@gravity-ui/icons'
import { Button } from '@heroui/react'
import { Button as Azione, I18nProvider } from 'react-aria-components'
import { App } from '../App'
import { Foglio } from '../componenti/Foglio'
import { riparti, useStato } from '../stato/negozio'
import { useDrawer } from '../stato/percorso'
import { ElencoCasi } from './ElencoCasi'
import { SimulaHR } from './SimulaHR'

/** Su un telefono: l’app a tutto schermo e, sopra, l’accesso alla parte dell’HR. */
export function Mobile() {
  const [aperto, cambia] = useDrawer('prototipo')
  const s = useStato()
  const attesa = s.richieste.filter((r) => r.stato === 'in-attesa' || r.stato === 'annullamento-richiesto').length
  return (
    <div className="flex h-dvh flex-col">
      <Azione
        onPress={() => cambia(true)}
        className="fuoco flex min-h-11 shrink-0 cursor-pointer items-center justify-between gap-3 bg-foreground px-4 pt-[env(safe-area-inset-top)] text-[14px] leading-5 text-white"
      >
        <span>Prototipo</span>
        <span className="flex items-center gap-1.5 font-medium">
          Simula HR, {attesa} in attesa
          <ChevronRight aria-hidden width={14} height={14} />
        </span>
      </Azione>
      <div className="min-h-0 flex-1 [--altezza-app:100%] [--sopra:0px]">
        <App />
      </div>
      <I18nProvider locale="it-IT">
        <Foglio aperto={aperto} cambia={cambia} titolo="Simula HR" descrizione="Rispondi al posto dell’HR.">
          <div className="flex flex-col gap-6">
            <SimulaHR />
            {/* Aprendo un caso l’app va alla sua schermata, che prende il posto di questo foglio. */}
            <section className="flex flex-col gap-3">
              <h3 className="titolo-sezione">Casi limite</h3>
              <ElencoCasi />
            </section>
            <Button variant="outline" fullWidth onPress={() => riparti()}>
              Ricomincia da capo
            </Button>
          </div>
        </Foglio>
      </I18nProvider>
    </div>
  )
}
