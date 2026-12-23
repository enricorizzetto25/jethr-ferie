import { ArrowLeft, ArrowRight } from '@gravity-ui/icons'
import { Button } from '@heroui/react'
import { useEffect, useRef } from 'react'
import { useStato } from '../stato/negozio'
import { Passo } from './Passo'
import { apriPasso, PASSI } from './passi'
import { useRichiudibile } from './useRichiudibile'

/** Su un computer: i passi in ordine, aperto solo quello in cui si è. Aprirne uno prepara il telefono accanto. */
export function Racconto() {
  const { passo } = useStato()
  const qui = PASSI.findIndex((p) => p.id === passo)
  const [aperto, alterna] = useRichiudibile()
  const attivo = useRef<HTMLLIElement>(null)
  useEffect(() => {
    attivo.current?.scrollIntoView({ block: 'nearest' })
  }, [passo])
  return (
    <section aria-labelledby="percorso" className="percorso">
      {/* Avanti e indietro stanno nel titolo: i passi hanno altezze diverse e i pulsanti non devono spostarsi sotto il puntatore. */}
      <div className="flex items-center justify-between gap-2">
        <h2 id="percorso" className="dati dati-sm">
          Percorso guidato
        </h2>
        <div className="flex items-center">
          <Button isIconOnly variant="outline" aria-label="Passo precedente" isDisabled={qui === 0} onPress={() => apriPasso(PASSI[qui - 1])}>
            <ArrowLeft />
          </Button>
          <p role="status" className="w-14 text-center text-sm text-muted">
            <span className="sr-only">Passo </span>
            {qui + 1} di {PASSI.length}
          </p>
          <Button isIconOnly aria-label="Passo successivo" isDisabled={qui === PASSI.length - 1} onPress={() => apriPasso(PASSI[qui + 1])}>
            <ArrowRight />
          </Button>
        </div>
      </div>
      <p className="pt-1 pb-3 text-sm">Sei Giulia, dipendente di un’azienda di 20 persone. È martedì 22 dicembre 2026.</p>
      <ol className="flex flex-col gap-1.5">
        {PASSI.map((p, i) => (
          <Passo
            key={p.id}
            ref={i === qui ? attivo : null}
            passo={p}
            attivo={i === qui}
            aperto={i === qui && aperto}
            premi={() => (i === qui ? alterna() : apriPasso(p))}
          />
        ))}
      </ol>
    </section>
  )
}
