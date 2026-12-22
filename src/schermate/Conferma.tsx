import { Button } from '@heroui/react'
import { useEffect, useRef } from 'react'
import { Foglio } from '../componenti/Foglio'

interface Props {
  aperto: boolean
  cambia: (a: boolean) => void
  titolo: string
  testo: string
  azione: string
  /** Rosso solo se si perde qualcosa. */
  distruttiva?: boolean
  conferma: () => void
}

/** Il pulsante che conferma cade dove prima c’era quello che apre il foglio: un doppio tocco non deve bastare. */
const PAUSA = 500

/** Conferma in drawer (R2). Toccare fuori, trascinare o tornare indietro vuol dire tenere la richiesta. */
export function Conferma({ aperto, cambia, titolo, testo, azione, distruttiva, conferma }: Props) {
  const da = useRef(0)
  useEffect(() => {
    if (aperto) da.current = performance.now()
  }, [aperto])
  return (
    <Foglio
      aperto={aperto}
      cambia={cambia}
      conferma
      titolo={titolo}
      descrizione={testo}
      piede={
        <>
          <Button
            fullWidth
            variant={distruttiva ? 'danger' : 'primary'}
            onPress={() => {
              if (performance.now() - da.current < PAUSA) return
              conferma()
              cambia(false)
            }}
          >
            {azione}
          </Button>
          <Button fullWidth variant="outline" autoFocus onPress={() => cambia(false)}>
            Tieni la richiesta
          </Button>
        </>
      }
    />
  )
}
