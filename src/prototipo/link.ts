import { useEffect } from 'react'
import { apriCaso, CASI } from './casi'
import { apriPasso, PASSI } from './racconto'

/** Link diretti: ?passo=risposta apre un passo del racconto, ?caso=07 un edge case del file Figma. */
export function useLink() {
  useEffect(() => {
    const url = new URL(location.href)
    const codice = url.searchParams.get('caso')?.padStart(2, '0')
    const caso = CASI.flatMap((g) => g.casi).find((c) => c.codice === codice)
    const passo = PASSI.find((p) => p.id === url.searchParams.get('passo'))
    if (caso) apriCaso(caso)
    else if (passo) apriPasso(passo)
    else return
    // Dal disco il browser non lascia cambiare l’indirizzo: ricaricando si riparte dallo stesso punto.
    if (url.protocol === 'file:') return
    url.searchParams.delete('caso')
    url.searchParams.delete('passo')
    history.replaceState(history.state, '', url)
  }, [])
}
