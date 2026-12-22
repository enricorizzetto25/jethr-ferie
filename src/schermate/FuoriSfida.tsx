import { Schermata } from '../componenti/Schermata'

/** Le altre sezioni dell’app esistono già in Jet HR: qui lo si dice, senza finte schermate. */
export function FuoriSfida({ titolo }: { titolo: string }) {
  return (
    <Schermata titolo={titolo} intestazione="grande">
      <p className="rounded-2xl bg-surface p-4 text-sm text-muted shadow-surface">
        Questa sezione non fa parte della challenge. Ferie e permessi sono in Assenze.
      </p>
    </Schermata>
  )
}
