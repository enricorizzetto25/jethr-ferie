import { ChevronLeft } from '@gravity-ui/icons'
import type { ReactNode, Ref } from 'react'
import { Button } from 'react-aria-components'
import { indietro, useDaDove } from '../stato/percorso'

interface Props {
  titolo: string
  rif: Ref<HTMLHeadingElement>
  /** «Annulla» nei form, «indietro» con il nome della schermata precedente altrove. */
  azione?: 'indietro' | 'annulla' | 'nessuna'
  destra?: ReactNode
}

export function NavigationBar({ titolo, rif, azione = 'indietro', destra }: Props) {
  const da = useDaDove() ?? 'Assenze'
  return (
    <div className="grid min-h-13 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4">
      <div className="justify-self-start">
        {azione === 'indietro' && (
          <Button
            onPress={() => indietro()}
            aria-label={`Indietro, ${da}`}
            className="fuoco -ml-2 flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg pr-2 pl-1 text-base"
          >
            <ChevronLeft aria-hidden width={18} height={18} className="shrink-0" />
            {da}
          </Button>
        )}
        {azione === 'annulla' && (
          <Button onPress={() => indietro()} className="azione-testo -ml-1 px-1 text-base">
            Annulla
          </Button>
        )}
      </div>
      <h1 ref={rif} tabIndex={-1} className="text-center text-base font-semibold outline-none">
        {titolo}
      </h1>
      <div className="justify-self-end">{destra}</div>
    </div>
  )
}
