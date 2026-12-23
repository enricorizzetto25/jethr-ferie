import { ChevronRight } from '@gravity-ui/icons'
import type { ReactNode, Ref } from 'react'
import { ElencoCasi } from './ElencoCasi'
import { PASSI, type Passo as Dati } from './passi'

interface Props {
  passo: Dati
  attivo: boolean
  aperto: boolean
  premi: () => void
  ref?: Ref<HTMLLIElement>
  children?: ReactNode
}

/** Un passo del percorso: cosa fare sul telefono e la scelta di progetto che spiega. */
export function Passo({ passo: p, attivo, aperto, premi, ref, children }: Props) {
  return (
    <li ref={ref} className={attivo ? 'passo passo--attivo' : 'passo'}>
      <button
        type="button"
        aria-current={attivo ? 'step' : undefined}
        aria-expanded={aperto}
        onClick={premi}
        className="fuoco tocco flex min-h-11 w-full items-center gap-3 px-3 text-left text-base"
      >
        <span aria-hidden className="dati dati-sm w-4 shrink-0">
          {PASSI.indexOf(p) + 1}
        </span>
        <span className="flex-1">{p.titolo}</span>
        <ChevronRight aria-hidden width={16} height={16} className="freccia" data-expanded={aperto} />
      </button>
      {aperto && (
        <>
          <div className="flex flex-col gap-3 pr-3 pb-3 pl-10 text-sm">
            <p>{p.telefono}</p>
            {p.scelta && (
              <p className="border-t border-(--dove-pressed) pt-3">
                <span className="font-semibold">Scelta. </span>
                {p.scelta}
              </p>
            )}
            {children}
          </div>
          {p.id === 'edge-case' && (
            <div className="px-1 pb-1">
              <ElencoCasi />
            </div>
          )}
        </>
      )}
    </li>
  )
}
