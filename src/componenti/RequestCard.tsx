import { dettaglio, nomeTipo, periodoDi, riga } from '../dominio/formato'
import type { Richiesta } from '../dominio/richieste'
import { DayPreview, HoursPreview } from './DayPreview'

/** La richiesta in grande. Lime finché i giorni sono tuoi, bianca quando non lo sono più. */
export function RequestCard({ richiesta: r, conto }: { richiesta: Richiesta; conto?: string }) {
  const viva = r.stato !== 'respinta' && r.stato !== 'annullata'
  const a = r.assenza
  return (
    <section
      aria-label="La tua richiesta"
      className={`flex flex-col gap-3 rounded-2xl p-4 ${viva ? 'bg-lime' : 'bg-surface shadow-surface'}`}
    >
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{nomeTipo(a.tipo)}</p>
        <p className="dati dati-lg">{periodoDi(a, true)}</p>
        <p className="text-sm">{a.tipo === 'ferie' ? dettaglio(a) : riga(a)}</p>
      </div>
      {a.tipo === 'ferie' ? <DayPreview ferie={a} spento={!viva} /> : <HoursPreview fascia={a} spento={!viva} suLime={viva} />}
      {conto && <p className="text-sm">{conto}</p>}
    </section>
  )
}
