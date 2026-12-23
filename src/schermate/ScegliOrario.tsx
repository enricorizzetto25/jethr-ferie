import { Button } from '@heroui/react'
import { useState } from 'react'
import { Radio, RadioGroup } from 'react-aria-components'
import { Foglio } from '../componenti/Foglio'
import { TimeWheel } from '../componenti/TimeWheel'
import type { Giorno } from '../dominio/calendario'
import { dataConGiorno, maiuscola, orario } from '../dominio/formato'
import { fini, inizi, type Fascia, type Minuti } from '../dominio/orario'

interface Props {
  aperto: boolean
  cambia: (aperto: boolean) => void
  giorno: Giorno
  da?: Minuti
  a?: Minuti
  occupate: readonly Fascia[]
  /** Il campo che ha aperto il foglio. */
  parte: 'da' | 'a'
  scegli: (orari: Fascia) => void
  /** «4 h di permesso, restano 21 h 30 min» */
  conta: (da: Minuti, a: Minuti) => string
}

const vicino = (valori: readonly Minuti[], t: Minuti) =>
  valori.reduce((scelto, v) => (Math.abs(v - t) < Math.abs(scelto - t) ? v : scelto), valori[0])

/** Senza una fine si propone un’ora: è il permesso più breve che ha senso chiedere. */
const fineProposta = (da: Minuti, occupate: readonly Fascia[], durata = 60) => vicino(fini(da, occupate), da + durata)

/**
 * P1 del Crazy 8 nel foglio: Dalle e Alle insieme, sotto la ruota con i soli orari possibili, ogni mezz’ora,
 * e il conto che si aggiorna. Spostando l’inizio la durata resta, come nei calendari.
 */
export function ScegliOrario({ aperto, cambia, giorno, da, a, occupate, parte, scegli, conta }: Props) {
  const iniziale = () => {
    const inizio = da ?? inizi(occupate)[0]
    return { parte, da: inizio, a: a ?? fineProposta(inizio, occupate) }
  }
  const [s, imposta] = useState(iniziale)
  // Riparte da capo a ogni apertura: chiudere senza confermare non cambia niente.
  const [prima, segna] = useState(aperto)
  if (prima !== aperto) {
    segna(aperto)
    if (aperto) imposta(iniziale())
  }

  const primo = s.parte === 'da'
  const muovi = (t: Minuti) => imposta(primo ? { ...s, da: t, a: fineProposta(t, occupate, s.a - s.da) } : { ...s, a: t })

  return (
    <Foglio
      aperto={aperto}
      cambia={cambia}
      titolo="A che ora?"
      descrizione={`${maiuscola(dataConGiorno(giorno))}, orario 9:00-18:00`}
      piede={
        <Button
          fullWidth
          onPress={() => {
            scegli({ da: s.da, a: s.a })
            cambia(false)
          }}
        >
          Conferma
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        <RadioGroup
          aria-label="Orario da cambiare"
          orientation="horizontal"
          value={s.parte}
          onChange={(p) => imposta({ ...s, parte: p as 'da' | 'a' })}
          className="grid grid-cols-2 gap-3"
        >
          {(['da', 'a'] as const).map((p) => (
            <Radio key={p} value={p} className="tocco time-value">
              <span className="text-xs text-muted">{p === 'da' ? 'Dalle' : 'Alle'}</span>
              <span className="dati dati-sm">{orario(s[p])}</span>
            </Radio>
          ))}
        </RadioGroup>
        <TimeWheel
          key={s.parte}
          nome={primo ? 'Dalle' : 'Alle'}
          orari={primo ? inizi(occupate) : fini(s.da, occupate)}
          valore={primo ? s.da : s.a}
          cambia={muovi}
        />
        <p role="status" className="text-sm font-medium">
          {conta(s.da, s.a)}
        </p>
      </div>
    </Foglio>
  )
}
