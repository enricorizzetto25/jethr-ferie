import { ArrowUturnCcwLeft, CircleCheck, CircleMinus, CircleXmark, Clock, Pencil } from '@gravity-ui/icons'
import { Chip } from '@heroui/react'
import { nomeStato, nomeStatoEsteso } from '../dominio/formato'
import type { Stato } from '../dominio/richieste'

const ASPETTO = {
  bozza: { color: 'default', Icona: Pencil },
  'in-attesa': { color: 'warning', Icona: Clock },
  approvata: { color: 'success', Icona: CircleCheck },
  respinta: { color: 'danger', Icona: CircleXmark },
  'annullamento-richiesto': { color: 'warning', Icona: ArrowUturnCcwLeft },
  annullata: { color: 'default', Icona: CircleMinus },
} as const

/** Stato della richiesta: icona, parola e colore insieme, mai solo il colore (WCAG 1.4.1). */
export function StatusChip({ stato, esteso }: { stato: Stato; esteso?: boolean }) {
  const { color, Icona } = ASPETTO[stato]
  return (
    <Chip color={color} variant="soft" className={esteso ? 'max-w-full px-3 py-1 text-sm whitespace-normal' : ''}>
      <Icona aria-hidden />
      <Chip.Label>{esteso ? nomeStatoEsteso(stato) : nomeStato[stato]}</Chip.Label>
    </Chip>
  )
}
