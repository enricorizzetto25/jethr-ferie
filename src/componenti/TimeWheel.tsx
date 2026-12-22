import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { orario } from '../dominio/formato'
import type { Minuti } from '../dominio/orario'

interface Props {
  nome: string
  /** Gli orari tra cui scegliere, in ordine. Quelli non possibili non ci sono. */
  orari: readonly Minuti[]
  valore: Minuti
  cambia: (orario: Minuti) => void
}

/** Quanto deve stare ferma la ruota prima che il valore valga. */
const FERMA = 110

/**
 * Una colonna di orari che scorre e si ferma su quello centrale. Oltre a scorrere si può toccare un valore
 * vicino (WCAG 2.5.7) o usare le frecce; il lettore di schermo la tratta come un valore da regolare.
 */
export function TimeWheel({ nome, orari, valore, cambia }: Props) {
  const rif = useRef<HTMLDivElement>(null)
  const indice = Math.max(0, orari.indexOf(valore))
  const [vicino, segnaVicino] = useState(indice)
  const pronta = useRef(false)
  const dito = useRef(false)
  const mouse = useRef<{ y: number; da: number; mosso: boolean } | null>(null)
  const attesa = useRef(0)

  const riga = () => (rif.current!.firstElementChild as HTMLElement).offsetHeight
  const alCentro = () => Math.min(orari.length - 1, Math.max(0, Math.round(rif.current!.scrollTop / riga())))

  // All’apertura la ruota è già al suo posto; poi, toccando un orario, ci arriva scorrendo.
  useLayoutEffect(() => {
    const calma = matchMedia('(prefers-reduced-motion: reduce)').matches
    rif.current!.scrollTo({ top: indice * riga(), behavior: pronta.current && !calma ? 'smooth' : 'instant' })
    pronta.current = true
  }, [indice])

  useLayoutEffect(() => () => clearTimeout(attesa.current), [])

  const ferma = () => {
    if (dito.current || !rif.current) return
    const i = alCentro()
    if (i !== indice) cambia(orari[i])
  }
  const aspetta = () => {
    clearTimeout(attesa.current)
    attesa.current = window.setTimeout(ferma, FERMA)
  }
  const alza = () => {
    dito.current = false
    aspetta()
  }

  // Il dito scorre da sé. Con il mouse il browser non trascina: lo si fa qui, per chi prova da computer.
  const prendi = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    mouse.current = { y: e.clientY, da: rif.current!.scrollTop, mosso: false }
  }
  const trascina = (e: PointerEvent) => {
    const m = mouse.current
    if (!m || (!m.mosso && Math.abs(e.clientY - m.y) < 4)) return
    if (!m.mosso) rif.current!.setPointerCapture(e.pointerId)
    m.mosso = dito.current = true
    rif.current!.dataset.trascina = 'true'
    rif.current!.scrollTop = m.da + m.y - e.clientY
  }
  const lascia = () => {
    const m = mouse.current
    mouse.current = null
    if (!m?.mosso) return
    // Prima arriva al valore più vicino, poi torna l’aggancio: al contrario farebbe uno scatto.
    dito.current = false
    const i = alCentro()
    rif.current!.scrollTop = i * riga()
    delete rif.current!.dataset.trascina
    ferma()
  }

  const tasti = (e: KeyboardEvent) => {
    const mossa = { ArrowDown: indice + 1, ArrowUp: indice - 1, Home: 0, End: orari.length - 1 }[e.key]
    if (mossa === undefined) return
    e.preventDefault()
    if (orari[mossa] !== undefined) cambia(orari[mossa])
  }

  return (
    <div className="time-wheel">
      <div
        ref={rif}
        role="spinbutton"
        tabIndex={0}
        aria-label={nome}
        aria-valuenow={valore}
        aria-valuemin={orari[0]}
        aria-valuemax={orari[orari.length - 1]}
        aria-valuetext={orario(orari[indice])}
        onKeyDown={tasti}
        onScroll={() => {
          segnaVicino(alCentro())
          aspetta()
        }}
        onTouchStart={() => (dito.current = true)}
        onTouchEnd={alza}
        onTouchCancel={alza}
        onPointerDown={prendi}
        onPointerMove={trascina}
        onPointerUp={lascia}
        onPointerCancel={lascia}
        className="time-wheel__times"
      >
        {orari.map((t, i) => (
          <div key={t} aria-hidden className="time-wheel__item" data-selected={i === vicino} onClick={() => cambia(t)}>
            {orario(t)}
          </div>
        ))}
      </div>
    </div>
  )
}
