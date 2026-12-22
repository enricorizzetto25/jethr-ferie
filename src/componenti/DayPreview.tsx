import { giorniLavorativi } from '../dominio/calendario'
import { giornoCorto, orario } from '../dominio/formato'
import { ORARIO, PASSI, siToccano, type Fascia } from '../dominio/orario'
import { parteDelGiorno, type Ferie } from '../dominio/richieste'

/** Un trattino per ogni giorno chiesto, mezzo se è mezza giornata. Il testo accanto dice già tutto. */
export function DayPreview({ ferie, spento }: { ferie: Ferie; spento?: boolean }) {
  const giorni = giorniLavorativi(ferie.inizio, ferie.fine)
  // Oltre una settimana i giorni non ci stanno con il numero: restano i trattini, con il primo e l’ultimo.
  const compatto = giorni.length > 5
  const pieno = spento ? 'bg-[#bcc3b8]' : 'bg-foreground'
  const trattino = (g: string) => {
    const parte = parteDelGiorno(ferie, g)
    return (
      <span className={`flex h-2 overflow-hidden rounded-[2px] ${spento ? 'bg-dove' : 'bg-foreground/20'}`}>
        <span className={`h-full flex-1 ${parte === 'pomeriggio' ? '' : pieno}`} />
        <span className={`h-full flex-1 ${parte === 'mattina' ? '' : pieno}`} />
      </span>
    )
  }
  const etichetta = (g: string) => (
    <span className="flex flex-col">
      <span className="text-xs">{giornoCorto(g)}</span>
      <span className="dati dati-sm">{Number(g.slice(8))}</span>
    </span>
  )
  if (compatto)
    return (
      <div aria-hidden className="testo-fermo flex flex-col gap-1">
        <div className="flex justify-between">
          {etichetta(giorni[0])}
          <span className="text-right">{etichetta(giorni[giorni.length - 1])}</span>
        </div>
        <div className="grid grid-cols-10 gap-1">
          {giorni.map((g) => (
            <span key={g}>{trattino(g)}</span>
          ))}
        </div>
      </div>
    )
  return (
    <div aria-hidden className="testo-fermo grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(giorni.length, 3)}, minmax(0, 1fr))` }}>
      {giorni.map((g) => (
        <span key={g} className="flex flex-col gap-1">
          {etichetta(g)}
          {trattino(g)}
        </span>
      ))}
    </div>
  )
}

/** «La tua giornata»: la fascia scelta sull’orario di lavoro, con la pausa in mezzo. */
export function HoursPreview({ fascia, occupate = [], spento, suLime }: { fascia?: Fascia; occupate?: readonly Fascia[]; spento?: boolean; suLime?: boolean }) {
  const meta = (f: Fascia) => PASSI.filter((p) => siToccano(p, f))
  const colore = (p: Fascia) =>
    fascia && siToccano(p, fascia)
      ? spento
        ? 'bg-[#bcc3b8]'
        : 'bg-foreground'
      : occupate.some((o) => siToccano(p, o))
        ? 'tratteggio'
        : suLime
          ? 'bg-foreground/20'
          : spento
            ? 'bg-dove'
            : 'bg-default-hover'
  const lato = (f: Fascia) => (
    <div className="flex flex-1 flex-col gap-1">
      <div className="flex gap-0.5">
        {meta(f).map((p) => (
          <span key={p.da} className={`h-2.5 flex-1 first:rounded-l-[3px] last:rounded-r-[3px] ${colore(p)}`} />
        ))}
      </div>
      <div className={`flex justify-between text-xs ${suLime ? 'text-su-lime' : 'text-muted'}`}>
        <span>{orario(f.da)}</span>
        <span>{orario(f.a)}</span>
      </div>
    </div>
  )
  return (
    <div aria-hidden className="testo-fermo flex items-start gap-1.5">
      {lato(ORARIO.mattina)}
      <span className={`-mt-1 text-xs ${suLime ? 'text-su-lime' : 'text-muted'}`}>pausa</span>
      {lato(ORARIO.pomeriggio)}
    </div>
  )
}
