import { Button } from '@heroui/react'
import { Radio, RadioGroup } from 'react-aria-components'
import { Foglio } from '../../componenti/Foglio'
import { Ruota, type Voce } from '../../componenti/Ruota'
import { dataConGiorno, maiuscola, orario } from '../../dominio/formato'
import { fini, inizi, type Minuti } from '../../dominio/orario'
import { fineProposta, useAllApertura, vicino, type PropsOrario } from './comune'

const oreDi = (validi: readonly Minuti[]): Voce[] =>
  [...new Set(validi.map((v) => Math.floor(v / 60)))].map((h) => ({ valore: h, testo: String(h) }))
const minutiDellOra = (validi: readonly Minuti[], h: number): Voce[] =>
  validi.filter((v) => Math.floor(v / 60) === h).map((v) => ({ valore: v % 60, testo: String(v % 60).padStart(2, '0') }))

/**
 * Prova B. P1 del Crazy 8 nel foglio: Dalle e Alle insieme, sotto le ruote con i soli orari possibili,
 * e il conto che si aggiorna. Spostando l’inizio la durata resta, come nei calendari.
 */
export function OrarioRuote({ aperto, cambia, giorno, da, a, occupate, parte, scegli, conta }: PropsOrario) {
  const partenza = da ?? inizi(occupate)[0]
  const [s, imposta] = useAllApertura(aperto, () => ({ parte, da: partenza, a: a ?? fineProposta(partenza, occupate) }))
  const primo = s.parte === 'da'
  const validi = primo ? inizi(occupate) : fini(s.da, occupate)
  const t = primo ? s.da : s.a
  const h = Math.floor(t / 60)
  const muovi = (nuovo: Minuti) => {
    const v = vicino(validi, nuovo)
    imposta(primo ? { ...s, da: v, a: fineProposta(v, occupate, s.a - s.da) } : { ...s, a: v })
  }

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
            <Radio key={p} value={p} className="estremo">
              <span className="text-xs text-muted">{p === 'da' ? 'Dalle' : 'Alle'}</span>
              <span className="dati dati-sm">{orario(s[p])}</span>
            </Radio>
          ))}
        </RadioGroup>
        <div className="ruote ruote--nostre" key={s.parte}>
          <Ruota nome={`${primo ? 'Dalle' : 'Alle'}, ora`} voci={oreDi(validi)} valore={h} cambia={(n) => muovi(n * 60 + (t % 60))} />
          <Ruota nome={`${primo ? 'Dalle' : 'Alle'}, minuti`} voci={minutiDellOra(validi, h)} valore={t % 60} cambia={(m) => muovi(h * 60 + m)} />
        </div>
        <p role="status" className="text-sm font-medium">
          {conta(s.da, s.a)}
        </p>
      </div>
    </Foglio>
  )
}
