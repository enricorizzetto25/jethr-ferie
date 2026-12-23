import { useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type PointerEvent, type Ref } from 'react'
import { vai } from '../stato/percorso'

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  verso: string
  da?: string
  ref?: Ref<HTMLAnchorElement>
}

/** Con il dito si aspetta un attimo: se sta scorrendo l’elenco, le righe non devono accendersi. */
const ATTESA_DITO = 60

/**
 * Sui telefoni :active non è affidabile per i link: lo stato premuto si segna qui,
 * con lo stesso attributo dei pulsanti di HeroUI.
 */
function usePremuto() {
  const [premuto, segna] = useState(false)
  const attesa = useRef(0)
  const lascia = () => {
    clearTimeout(attesa.current)
    segna(false)
  }
  return {
    'data-pressed': premuto || undefined,
    onPointerDown: (e: PointerEvent) => {
      if (e.button === 0) attesa.current = window.setTimeout(() => segna(true), e.pointerType === 'touch' ? ATTESA_DITO : 0)
    },
    onPointerUp: lascia,
    onPointerCancel: lascia,
    onPointerLeave: lascia,
  }
}

/** Link vero (si apre in una scheda, il lettore di schermo lo annuncia come tale) con la cronologia dell’app. */
export function Collegamento({ verso, da, onClick, ...resto }: Props) {
  const premuto = usePremuto()
  const premi = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    vai(verso, { da })
  }
  return <a href={`#${verso}`} onClick={premi} {...premuto} {...resto} />
}
