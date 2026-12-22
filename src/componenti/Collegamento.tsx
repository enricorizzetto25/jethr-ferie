import type { AnchorHTMLAttributes, MouseEvent, Ref } from 'react'
import { vai } from '../stato/percorso'

interface Props extends AnchorHTMLAttributes<HTMLAnchorElement> {
  verso: string
  da?: string
  ref?: Ref<HTMLAnchorElement>
}

/** Link vero (si apre in una scheda, il lettore di schermo lo annuncia come tale) con la cronologia dell’app. */
export function Collegamento({ verso, da, onClick, ...resto }: Props) {
  const premi = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    vai(verso, { da })
  }
  return <a href={`#${verso}`} onClick={premi} {...resto} />
}
