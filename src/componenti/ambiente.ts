import { useEffect, useState } from 'react'
import { useStato } from '../stato/negozio'

/** Il telefono disegnato nella pagina di presentazione. Su un telefono vero le barre di sistema ci sono già. */
export const inCornice = window.parent !== window

/** Testo molto grande o schermo basso: i pulsanti in fondo scorrono con il contenuto (WCAG 1.4.4, 1.4.10). */
export function useSpazioStretto() {
  const { testo } = useStato()
  const misura = () =>
    window.innerHeight < 560 || (parseFloat(getComputedStyle(document.documentElement).fontSize) / 16) * (testo / 100) > 1.45
  const [stretto, imposta] = useState(misura)
  useEffect(() => {
    const aggiorna = () => imposta(misura())
    aggiorna()
    window.addEventListener('resize', aggiorna)
    return () => window.removeEventListener('resize', aggiorna)
  })
  return stretto
}
