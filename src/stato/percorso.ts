import { useCallback, useEffect, useSyncExternalStore } from 'react'

/**
 * Percorsi con l’hash e cronologia del browser: Indietro di Android, il gesto di iOS e il pulsante
 * del browser fanno la stessa cosa. Anche i drawer sono una voce della cronologia, così Indietro
 * chiude prima il foglio e poi la schermata (AN2 in Figma).
 */

interface VoceStoria {
  /** Quante voci dell’app ci sono sotto questa. */
  n: number
  drawer?: string
  /** Titolo della schermata precedente, per l’etichetta di «indietro». */
  da?: string
}

const ascoltatori = new Set<() => void>()
const avvisa = () => ascoltatori.forEach((f) => f())

/** history.back() arriva in ritardo: finché non è arrivato, una seconda chiusura toglierebbe anche la schermata. */
let chiudendo = false
const tornato = () => {
  chiudendo = false
  avvisa()
}
const ascolta = (f: () => void) => {
  if (!ascoltatori.size) {
    window.addEventListener('popstate', tornato)
    window.addEventListener('hashchange', avvisa)
  }
  ascoltatori.add(f)
  return () => {
    ascoltatori.delete(f)
    if (!ascoltatori.size) {
      window.removeEventListener('popstate', tornato)
      window.removeEventListener('hashchange', avvisa)
    }
  }
}

const voce = (): VoceStoria => (history.state as VoceStoria | null) ?? { n: 0 }
const percorso = () => location.hash.replace(/^#/, '') || '/assenze'

export const usePercorso = () => useSyncExternalStore(ascolta, percorso)
export const useDaDove = () => useSyncExternalStore(ascolta, () => voce().da)
export const leggiPercorso = percorso

const scrivi = (come: 'pushState' | 'replaceState', stato: VoceStoria, dove?: string) => {
  history[come](stato, '', dove ? `#${dove}` : undefined)
  avvisa()
}

/** Va a una schermata. Se un drawer è aperto, ne prende il posto: tornando indietro non riappare. */
export function vai(dove: string, opzioni: { sostituisci?: boolean; da?: string } = {}) {
  const v = voce()
  const sostituisce = opzioni.sostituisci || !!v.drawer
  scrivi(sostituisce ? 'replaceState' : 'pushState', { n: sostituisce ? v.n : v.n + 1, da: opzioni.da ?? (sostituisce ? v.da : undefined) }, dove)
}

export function indietro(altrimenti = '/assenze') {
  if (voce().n > 0) history.back()
  else scrivi('replaceState', { n: 0 }, altrimenti)
}

export function useDrawer(nome: string) {
  const aperto = useSyncExternalStore(ascolta, () => voce().drawer === nome)
  const cambia = useCallback(
    (apri: boolean) => {
      const v = voce()
      if (apri && v.drawer !== nome) {
        // Passare da un drawer a un altro (Dalle, Alle) resta un passo solo.
        if (v.drawer) scrivi('replaceState', { ...v, drawer: nome })
        else scrivi('pushState', { n: v.n + 1, drawer: nome, da: v.da })
      } else if (!apri && v.drawer === nome && !chiudendo) {
        chiudendo = true
        history.back()
      }
    },
    [nome],
  )
  return [aperto, cambia] as const
}

/** Dopo un ricaricamento non ha senso ritrovarsi con un drawer aperto. */
export function useChiudiDrawerAllAvvio() {
  useEffect(() => {
    const v = voce()
    if (v.drawer) scrivi('replaceState', { n: v.n, da: v.da })
  }, [])
}
