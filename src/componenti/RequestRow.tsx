import { ChevronRight } from '@gravity-ui/icons'
import { riga, titolo } from '../dominio/formato'
import type { Richiesta } from '../dominio/richieste'
import { apriModulo, moduloDa } from '../stato/negozio'
import { Collegamento } from './Collegamento'
import { StatusChip } from './StatusChip'

/** Una riga, una richiesta. La bozza riapre il form da dove era rimasto. */
export function RequestRow({ richiesta: r, da }: { richiesta: Richiesta; da: string }) {
  const bozza = r.stato === 'bozza'
  return (
    <li>
      <Collegamento
        verso={bozza ? `/richiesta/${r.assenza.tipo}` : `/richieste/${r.id}`}
        da={da}
        onClick={bozza ? () => apriModulo(moduloDa(r, 'bozza')) : undefined}
        className="fuoco flex min-h-14 items-center gap-3 rounded-2xl px-4 py-2 hover:bg-default/60"
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="min-w-[9.5rem] flex-1">
            <span className="block text-sm font-medium">{titolo(r.assenza)}</span>
            <span className="block text-xs text-muted">
              {riga(r.assenza)}
              {bozza && ', da inviare'}
            </span>
          </span>
          <StatusChip stato={r.stato} />
        </span>
        <ChevronRight aria-hidden width={16} height={16} className="shrink-0" />
      </Collegamento>
    </li>
  )
}

export function RequestList({ richieste, da }: { richieste: Richiesta[]; da: string }) {
  return (
    <ul className="flex flex-col rounded-2xl bg-surface py-1 shadow-surface">
      {richieste.map((r) => (
        <RequestRow key={r.id} richiesta={r} da={da} />
      ))}
    </ul>
  )
}
