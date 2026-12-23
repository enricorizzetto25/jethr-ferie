import { useSyncExternalStore } from 'react'
import { useLink } from './link'
import { Mobile } from './Mobile'
import { Vetrina } from './Vetrina'

const largo = window.matchMedia('(min-width: 760px)')

/** Stessa app ovunque: dentro la cornice su un computer, a tutto schermo su un telefono. */
export function Prototipo() {
  const ampio = useSyncExternalStore(
    (f) => {
      largo.addEventListener('change', f)
      return () => largo.removeEventListener('change', f)
    },
    () => largo.matches,
  )
  useLink()
  return ampio ? <Vetrina /> : <Mobile />
}
