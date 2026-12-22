import { Check, CircleMinus, Clock, Xmark } from '@gravity-ui/icons'
import { momento } from '../dominio/formato'
import type { Richiesta, TipoEvento } from '../dominio/richieste'

type Tono = 'fatto' | 'attesa' | 'si' | 'no'
interface Passo {
  titolo: string
  dettaglio: string
  tono: Tono
}

const EVENTI: Record<TipoEvento, { titolo: string; tono: Tono }> = {
  inviata: { titolo: 'Inviata', tono: 'fatto' },
  vista: { titolo: 'Vista dall’HR', tono: 'fatto' },
  approvata: { titolo: 'Approvata dall’HR', tono: 'si' },
  respinta: { titolo: 'Respinta dall’HR', tono: 'no' },
  annullata: { titolo: 'Annullata da te', tono: 'fatto' },
  'annullamento-chiesto': { titolo: 'Annullamento chiesto', tono: 'fatto' },
  'annullamento-confermato': { titolo: 'Annullamento confermato dall’HR', tono: 'fatto' },
  'annullamento-negato': { titolo: 'Annullamento respinto dall’HR', tono: 'no' },
}

const COLORE: Record<Tono, string> = {
  fatto: 'bg-default',
  attesa: 'bg-warning-soft text-warning-soft-foreground',
  si: 'bg-success-soft text-success-soft-foreground',
  no: 'bg-danger-soft text-danger-soft-foreground',
}

const icona = (p: Passo, ultimo: boolean) => {
  if (p.tono === 'attesa') return Clock
  if (p.tono === 'no') return Xmark
  return ultimo && p.titolo.startsWith('Annullata') ? CircleMinus : Check
}

/** Cosa è successo e cosa manca. L’ultimo passo in attesa dice come arriverà la risposta. */
export function Timeline({ richiesta: r, avvisi, breve }: { richiesta: Richiesta; avvisi: boolean; breve?: boolean }) {
  const passi: Passo[] = r.eventi
    .filter((e) => !breve || e.tipo === 'inviata')
    .map((e) => ({ ...EVENTI[e.tipo], dettaglio: momento(e.quando) }))
  if (r.stato === 'in-attesa' || r.stato === 'annullamento-richiesto')
    passi.push({
      titolo: 'Decisione dell’HR',
      dettaglio: avvisi ? 'Ti avvisiamo appena risponde' : 'Trovi la risposta in Assenze',
      tono: 'attesa',
    })
  return (
    <ol className="flex flex-col rounded-2xl bg-surface p-4 shadow-surface">
      {passi.map((p, i) => {
        const Icona = icona(p, i === passi.length - 1)
        const ultimo = i === passi.length - 1
        return (
          <li key={i} className="flex gap-3">
            <span aria-hidden className="flex flex-col items-center">
              <span className={`grid size-6 shrink-0 place-items-center rounded-full ${COLORE[p.tono]}`}>
                <Icona width={14} height={14} />
              </span>
              {!ultimo && <span className="my-1 w-0.5 flex-1 rounded bg-dove" />}
            </span>
            <span className={ultimo ? '' : 'pb-4'}>
              <span className="block text-sm leading-6 font-medium">{p.titolo}</span>
              <span className="block text-xs text-muted">{p.dettaglio}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
