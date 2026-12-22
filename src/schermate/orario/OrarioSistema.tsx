import { Button } from '@heroui/react'
import { useEffect, useRef } from 'react'
import { Foglio } from '../../componenti/Foglio'
import { Ruota, type Voce } from '../../componenti/Ruota'
import { dataConGiorno, maiuscola, orario } from '../../dominio/formato'
import { fini, inizi } from '../../dominio/orario'
import { fineProposta, useAllApertura, vicino, type PropsOrario } from './comune'

const due = (n: number) => String(n).padStart(2, '0')
const MINUTI: Voce[] = [0, 30].map((m) => ({ valore: m, testo: due(m) }))

/**
 * Prova A. Il selettore a ruote di iOS (UIDatePicker, stile wheels, intervallo di 30 minuti) dentro il foglio.
 * Come nel sistema: tutte le 24 ore, quelle non valide in grigio, e se ti fermi lì la ruota torna indietro.
 */
export function OrarioSistema({ aperto, cambia, giorno, da, a, occupate, parte, scegli }: PropsOrario) {
  const partenza = da ?? inizi(occupate)[0]
  const [s, imposta] = useAllApertura(aperto, () => ({ passo: parte, da: partenza, a: a ?? fineProposta(partenza, occupate) }))
  const titolo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (aperto) titolo.current?.focus()
  }, [aperto, s.passo])

  const primo = s.passo === 'da'
  const validi = primo ? inizi(occupate) : fini(s.da, occupate)
  const t = primo ? s.da : s.a
  const muovi = (nuovo: number) => {
    const v = vicino(validi, nuovo)
    imposta(primo ? { ...s, da: v, a: a ?? fineProposta(v, occupate) } : { ...s, a: v })
  }
  const ore: Voce[] = Array.from({ length: 24 }, (_, h) => ({
    valore: h,
    testo: due(h),
    spenta: !validi.some((v) => Math.floor(v / 60) === h),
  }))

  return (
    <Foglio
      aperto={aperto}
      cambia={cambia}
      rifTitolo={titolo}
      titolo={primo ? 'Da che ora?' : 'Fino a che ora?'}
      descrizione={`${maiuscola(dataConGiorno(giorno))}, ${primo ? 'orario 9:00-18:00' : `dalle ${orario(s.da)}`}`}
      piede={
        <Button
          fullWidth
          onPress={() => {
            const fine = a !== undefined && fini(s.da, occupate).includes(a) ? a : undefined
            if (!primo) scegli({ da: s.da, a: s.a })
            else if (fine !== undefined) scegli({ da: s.da, a: fine })
            else return imposta({ ...s, passo: 'a', a: fineProposta(s.da, occupate) })
            cambia(false)
          }}
        >
          {primo && !(a !== undefined && fini(s.da, occupate).includes(a)) ? 'Avanti' : 'Fatto'}
        </Button>
      }
    >
      <div className="ruote ruote--sistema" key={s.passo}>
        <Ruota nome="Ora" voci={ore} valore={Math.floor(t / 60)} cambia={(h) => muovi(h * 60 + (t % 60))} />
        <Ruota nome="Minuti" voci={MINUTI} valore={t % 60} cambia={(m) => muovi(Math.floor(t / 60) * 60 + m)} />
      </div>
    </Foglio>
  )
}
