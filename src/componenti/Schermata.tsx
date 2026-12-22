import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { inCornice, useSpazioStretto } from './ambiente'
import { NavigationBar } from './NavigationBar'
import { StatusBar } from './StatusBar'
import { TabBar } from './TabBar'

interface Props {
  titolo: string
  /** «grande» per la schermata principale della sezione, barra di navigazione per le altre. */
  intestazione?: 'grande' | 'indietro' | 'annulla' | 'solo-titolo' | 'nessuna'
  destra?: ReactNode
  /** Azioni sempre a portata di pollice, sopra la tab bar. */
  piede?: ReactNode
  tabBar?: boolean
  children: ReactNode
}

let primaSchermata = true

export function Schermata({ titolo, intestazione = 'indietro', destra, piede, tabBar = true, children }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null)
  const fondo = useRef<HTMLDivElement>(null)
  const stretto = useSpazioStretto()

  // A ogni schermata il lettore di schermo riparte dal titolo (WCAG 2.4.3).
  useEffect(() => {
    document.title = `${titolo} · Prototipo ferie e permessi`
    if (!primaSchermata) h1.current?.focus({ preventScroll: true })
    primaSchermata = false
  }, [titolo])

  // I messaggi temporanei stanno sopra le azioni, senza coprirle.
  useLayoutEffect(() => {
    const el = fondo.current
    if (!el) return
    const misura = () => document.documentElement.style.setProperty('--altezza-piede', `${el.offsetHeight}px`)
    const oss = new ResizeObserver(misura)
    oss.observe(el)
    misura()
    return () => oss.disconnect()
  }, [])

  const azioni = piede && <div className="flex flex-col gap-2">{piede}</div>
  return (
    <div className="flex h-(--altezza-app,100dvh) flex-col bg-background pt-(--sopra,env(safe-area-inset-top))">
      {inCornice && <StatusBar />}
      {(intestazione === 'indietro' || intestazione === 'annulla' || intestazione === 'solo-titolo') && (
        <NavigationBar titolo={titolo} rif={h1} azione={intestazione === 'solo-titolo' ? 'nessuna' : intestazione} destra={destra} />
      )}
      <main className="entra min-h-0 flex-1 scroll-pb-4 overflow-y-auto overscroll-contain px-4 pb-4">
        {intestazione === 'grande' && (
          <h1 ref={h1} tabIndex={-1} className="dati dati-lg pt-3 pb-4 outline-none">
            {titolo}
          </h1>
        )}
        {intestazione === 'nessuna' && (
          <h1 ref={h1} tabIndex={-1} className="dati dati-xl pt-3 pb-3 outline-none">
            {titolo}
          </h1>
        )}
        {children}
        {stretto && azioni && <div className="pt-4">{azioni}</div>}
      </main>
      <div
        ref={fondo}
        className="flex shrink-0 flex-col gap-2 px-4 pt-1"
        style={{ paddingBottom: inCornice ? 28 : 'max(12px, env(safe-area-inset-bottom))' }}
      >
        {!stretto && azioni}
        {tabBar && <TabBar />}
      </div>
    </div>
  )
}

/** Titolo di sezione dentro una schermata. */
export function Sezione({ titolo, azione, prima, children }: { titolo: string; azione?: ReactNode; prima?: boolean; children: ReactNode }) {
  return (
    <section className={`flex flex-col gap-2 ${prima ? '' : 'pt-5'}`}>
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3">
        <h2 className="text-base font-medium">{titolo}</h2>
        {azione}
      </div>
      {children}
    </section>
  )
}
