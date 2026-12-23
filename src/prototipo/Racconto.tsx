import { ArrowLeft, ArrowRight, ChevronRight } from '@gravity-ui/icons'
import { Button } from '@heroui/react'
import { useEffect, useRef } from 'react'
import { useStato } from '../stato/negozio'
import { ElencoCasi } from './ElencoCasi'
import { apriPasso, PASSI } from './racconto'
import { useRichiudibile } from './useRichiudibile'

/** La traccia di chi presenta: i passi in ordine, aperto solo quello in cui si è. */
export function Racconto() {
  const { passo } = useStato()
  const qui = PASSI.findIndex((p) => p.id === passo)
  const [aperto, alterna] = useRichiudibile()
  const attivo = useRef<HTMLLIElement>(null)
  useEffect(() => {
    attivo.current?.scrollIntoView({ block: 'nearest' })
  }, [passo])
  return (
    <nav aria-label="Passi" className="flex flex-col gap-3">
      {/* Sopra l’elenco: i passi hanno altezze diverse e i pulsanti non devono spostarsi sotto il puntatore. */}
      <div className="flex items-center gap-2">
        <Button isIconOnly variant="outline" aria-label="Passo precedente" isDisabled={qui === 0} onPress={() => apriPasso(PASSI[qui - 1])}>
          <ArrowLeft />
        </Button>
        <Button isIconOnly aria-label="Passo successivo" isDisabled={qui === PASSI.length - 1} onPress={() => apriPasso(PASSI[qui + 1])}>
          <ArrowRight />
        </Button>
        <p role="status" className="pl-2 text-sm text-muted">
          Passo {qui + 1} di {PASSI.length}
        </p>
      </div>
      <ol className="flex flex-col gap-1.5">
        {PASSI.map((p, i) => (
          <li key={p.id} ref={i === qui ? attivo : null} className={i === qui ? 'passo passo--attivo' : 'passo'}>
            <button
              type="button"
              aria-current={i === qui ? 'step' : undefined}
              aria-expanded={i === qui && aperto}
              onClick={() => (i === qui ? alterna() : apriPasso(p))}
              className="fuoco tocco flex min-h-11 w-full items-center gap-3 px-3 text-left text-base"
            >
              <span aria-hidden className="dati dati-sm w-4 shrink-0">
                {i + 1}
              </span>
              <span className="flex-1">{p.titolo}</span>
              <ChevronRight aria-hidden width={16} height={16} className="freccia" data-expanded={i === qui && aperto} />
            </button>
            {i === qui && aperto && (
              <>
                <div className="flex flex-col gap-3 pr-3 pb-3 pl-10 text-sm">
                  <p>{p.telefono}</p>
                  {p.scelta && (
                    <p className="border-t border-(--dove-pressed) pt-3">
                      <span className="font-semibold">Scelta. </span>
                      {p.scelta}
                    </p>
                  )}
                </div>
                {p.id === 'casi-limite' && (
                  <div className="px-1 pb-1">
                    <ElencoCasi />
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
