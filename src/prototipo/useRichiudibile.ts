import { useState } from 'react'
import { useStato } from '../stato/negozio'

/**
 * Il passo o il caso in cui sei si apre da solo e si richiude con un altro clic, senza toccare il telefono:
 * chi sta provando una richiesta non perde quello che ha scritto. `giro` cambia a ogni nuovo passo o caso.
 */
export function useRichiudibile(): [aperto: boolean, alterna: () => void] {
  const { giro } = useStato()
  const [chiuso, cambia] = useState<number>()
  const aperto = chiuso !== giro
  return [aperto, () => cambia(aperto ? giro : undefined)]
}
