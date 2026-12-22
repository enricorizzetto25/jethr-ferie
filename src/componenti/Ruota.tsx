import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

export interface Voce {
  valore: number
  testo: string
  /** Si vede ma non si può scegliere, come nei selettori di sistema. */
  spenta?: boolean
}

interface Props {
  nome: string
  voci: readonly Voce[]
  valore: number
  cambia: (valore: number) => void
}

/** Quanto deve stare ferma la ruota prima che il valore valga. */
const FERMA = 110

/**
 * Una colonna che scorre e si ferma sul valore centrale. Oltre a scorrere si può toccare un valore
 * vicino (WCAG 2.5.7) o usare le frecce; il lettore di schermo la tratta come un valore da regolare.
 */
export function Ruota({ nome, voci, valore, cambia }: Props) {
  const rif = useRef<HTMLDivElement>(null)
  const indice = Math.max(0, voci.findIndex((v) => v.valore === valore))
  const [vicino, segnaVicino] = useState(indice)
  const [scatto, scatta] = useState(0)
  const pronta = useRef(-1)
  const dito = useRef(false)
  const mouse = useRef<{ y: number; da: number; mosso: boolean } | null>(null)
  const attesa = useRef(0)

  const riga = () => (rif.current!.firstElementChild as HTMLElement).offsetHeight
  const alCentro = () => Math.min(voci.length - 1, Math.max(0, Math.round(rif.current!.scrollTop / riga())))

  // Se cambia l’elenco la ruota salta al suo posto; se cambia solo il valore ci arriva scorrendo.
  useLayoutEffect(() => {
    const calma = matchMedia('(prefers-reduced-motion: reduce)').matches
    const stessa = pronta.current === voci.length
    pronta.current = voci.length
    rif.current!.scrollTo({ top: indice * riga(), behavior: stessa && !calma ? 'smooth' : 'instant' })
  }, [indice, voci.length, scatto])

  useLayoutEffect(() => () => clearTimeout(attesa.current), [])

  const ferma = () => {
    if (dito.current || !rif.current) return
    const i = alCentro()
    if (i === indice) return
    cambia(voci[i].valore)
    // Se il valore non era valido chi ci usa ne ha tenuto un altro: la ruota torna lì.
    scatta((n) => n + 1)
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

  const vai = (i: number, passo: number) => {
    while (voci[i]?.spenta) i += passo
    if (voci[i]) cambia(voci[i].valore)
  }
  const tasti = (e: KeyboardEvent) => {
    const mossa = { ArrowDown: [indice + 1, 1], ArrowUp: [indice - 1, -1], Home: [0, 1], End: [voci.length - 1, -1] }[e.key]
    if (!mossa) return
    e.preventDefault()
    vai(mossa[0], mossa[1])
  }

  return (
    <div
      ref={rif}
      role="spinbutton"
      tabIndex={0}
      aria-label={nome}
      aria-valuenow={valore}
      aria-valuemin={voci[0].valore}
      aria-valuemax={voci[voci.length - 1].valore}
      aria-valuetext={voci[indice].testo}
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
      className="ruota"
    >
      {voci.map((v, i) => (
        <div key={v.valore} aria-hidden className="ruota__voce" data-vicina={i === vicino} data-spenta={v.spenta} onClick={() => !v.spenta && cambia(v.valore)}>
          <span>{v.testo}</span>
        </div>
      ))}
    </div>
  )
}
