import { Calendar, RangeCalendar } from '@heroui/react'
import { getWeeksInMonth, type CalendarDate } from '@internationalized/date'
import { useContext, useEffect, useRef, useState, type CSSProperties, type RefCallback } from 'react'
import { RangeCalendarStateContext, type DateValue } from 'react-aria-components'
import {
  aData,
  aGiorno,
  annoDi,
  eLavorativo,
  nomeFestivo,
  piuGiorni,
  primoDelMese,
  primoDelMeseDopo,
  primoDelMesePrima,
  type Giorno,
} from '../dominio/calendario'
import { orario, periodo, periodoDi } from '../dominio/formato'
import { giornoPieno } from '../dominio/orario'
import { fineDi, impegna, inizioDi, occupateIl, type Richiesta } from '../dominio/richieste'

interface Comuni {
  oggi: Giorno
  richieste: readonly Richiesta[]
  /** Richiesta che si sta modificando: i suoi giorni tornano liberi. */
  esclusa?: string
}

/** EC 19: si può chiedere dal primo giorno del mese scorso. Oltre, le buste paga sono chiuse (parametro). */
const limiti = (oggi: Giorno) => ({ min: primoDelMesePrima(oggi), max: `${annoDi(oggi) + 1}-12-31` })

const impegnate = ({ richieste, esclusa }: Comuni) => richieste.filter((r) => r.id !== esclusa && impegna(r))

const occupato = (g: Giorno, p: Comuni) => impegnate(p).some((r) => g >= inizioDi(r.assenza) && g <= fineDi(r.assenza))

function indisponibile(g: Giorno, p: Comuni) {
  return !eLavorativo(g) || giornoPieno(occupateIl(g, p.richieste, p.esclusa))
}

/** EC 06: il lettore di schermo dice anche perché un giorno non si può scegliere. */
function motivo(g: Giorno, p: Comuni): string | undefined {
  const festa = nomeFestivo(g)
  if (festa) return `Festivo, ${festa}`
  if (!eLavorativo(g)) return 'Fine settimana'
  const r = impegnate(p).find((x) => g >= inizioDi(x.assenza) && g <= fineDi(x.assenza))
  return r && nomeOccupazione(r)
}

const nomeOccupazione = (r: Richiesta) => {
  const approvata = r.stato !== 'in-attesa'
  return r.assenza.tipo === 'ferie'
    ? `ferie ${approvata ? 'già approvate' : 'in attesa'}`
    : `permesso ${approvata ? 'approvato' : 'in attesa'} ${orario(r.assenza.da)}-${orario(r.assenza.a)}`
}

const descrivi =
  (testo?: string): RefCallback<HTMLElement> =>
  (el) => {
    if (testo) el?.setAttribute('aria-description', testo)
    else el?.removeAttribute('aria-description')
  }

function impegnateNel(mese: Giorno, p: Comuni) {
  const fine = piuGiorni(primoDelMeseDopo(mese), -1)
  return impegnate(p)
    .filter((r) => inizioDi(r.assenza) <= fine && fineDi(r.assenza) >= mese)
    .sort((a, b) => inizioDi(a.assenza).localeCompare(inizioDi(b.assenza)))
}

function Legenda({ mese, ...p }: Comuni & { mese: Giorno }) {
  const righe = impegnateNel(mese, p)
  if (!righe.length) return null
  return (
    <ul className="flex flex-col gap-1 pt-1 text-xs text-muted">
      {righe.map((r) => (
        <li key={r.id} className="flex items-baseline gap-2">
          <span aria-hidden className="size-1 shrink-0 -translate-y-0.5 rounded-full bg-foreground" />
          {r.assenza.tipo === 'ferie' ? periodo(r.assenza.inizio, r.assenza.fine) : periodoDi(r.assenza)}, {nomeOccupazione(r)}
        </li>
      ))}
    </ul>
  )
}

interface PropsPeriodo extends Comuni {
  inizio?: Giorno
  fine?: Giorno
  /** Giorni che si sovrappongono ad altre richieste (EC 07). */
  inConflitto: readonly Giorno[]
  cambia: (inizio: Giorno, fine: Giorno) => void
  /** Vero dopo il primo tocco, finché non arriva il secondo. */
  aMeta: (si: boolean) => void
}

export function CalendarioPeriodo({ inizio, fine, inConflitto, cambia, aMeta, ...p }: PropsPeriodo) {
  const { min, max } = limiti(p.oggi)
  const [vista, imposta] = useState<DateValue>(() => aData(inizio ?? p.oggi))
  return (
    <>
      <RangeCalendar
        aria-label="Giorni di ferie"
        firstDayOfWeek="mon"
        allowsNonContiguousRanges
        minValue={aData(min)}
        maxValue={aData(max)}
        focusedValue={vista}
        onFocusChange={imposta}
        value={inizio && fine ? { start: aData(inizio), end: aData(fine) } : null}
        onChange={(v) => v && cambia(aGiorno(v.start), aGiorno(v.end))}
        isDateUnavailable={(d) => indisponibile(aGiorno(d), p)}
      >
        <PrimoTocco avvisa={(g) => cambia(g, g)} aMeta={aMeta} />
        <RangeCalendar.Header>
          <RangeCalendar.Heading />
          <RangeCalendar.NavButton slot="previous" />
          <RangeCalendar.NavButton slot="next" />
        </RangeCalendar.Header>
        <RangeCalendar.Grid weekdayStyle="short">
          <RangeCalendar.GridHeader>{(g) => <RangeCalendar.HeaderCell>{g}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
          <RangeCalendar.GridBody>
            {(d) => {
              const g = aGiorno(d)
              return (
                <RangeCalendar.Cell date={d} ref={descrivi(motivo(g, p))} className={inConflitto.includes(g) ? 'in-conflitto' : undefined}>
                  {({ formattedDate }) => (
                    <>
                      {formattedDate}
                      {occupato(g, p) && eLavorativo(g) && <RangeCalendar.CellIndicator />}
                    </>
                  )}
                </RangeCalendar.Cell>
              )
            }}
          </RangeCalendar.GridBody>
        </RangeCalendar.Grid>
      </RangeCalendar>
      <Legenda mese={primoDelMese(aGiorno(vista))} {...p} />
    </>
  )
}

/**
 * Il primo tocco vale già come richiesta di un giorno: chi chiede un giorno solo ha finito,
 * chi ne chiede di più tocca l’ultimo. HeroUI aspetterebbe sempre il secondo tocco.
 */
function PrimoTocco({ avvisa, aMeta }: { avvisa: (g: Giorno) => void; aMeta: (si: boolean) => void }) {
  const ancora = useContext(RangeCalendarStateContext)?.anchorDate ?? null
  const g = ancora ? aGiorno(ancora as CalendarDate) : null
  const ultimo = useRef<string | null>(null)
  useEffect(() => {
    if (g === ultimo.current) return
    ultimo.current = g
    aMeta(g !== null)
    if (g) avvisa(g)
  })
  return null
}

interface PropsGiorno extends Comuni {
  giorno: Giorno
  scegli: (g: Giorno) => void
}

/** Quante righe ha la legenda nel mese più pieno tra quelli che si possono aprire. */
function legendaPiuLunga(min: Giorno, max: Giorno, p: Comuni) {
  let righe = 0
  for (let mese = primoDelMese(min); mese <= max; mese = primoDelMeseDopo(mese)) righe = Math.max(righe, impegnateNel(mese, p).length)
  return righe
}

/**
 * Sta in un foglio ancorato in basso: se l’altezza cambiasse con il mese, le frecce si sposterebbero sotto il dito
 * e il tocco dopo cadrebbe su un giorno, che chiude il foglio. L’altezza è sempre quella del mese più lungo.
 */
export function CalendarioGiorno({ giorno, scegli, ...p }: PropsGiorno) {
  const { min, max } = limiti(p.oggi)
  const [vista, imposta] = useState<DateValue>(() => aData(giorno))
  const mese = primoDelMese(aGiorno(vista))
  const righe = impegnateNel(mese, p).length
  return (
    <div className="calendario-fermo">
      <Calendar
        aria-label="Giorno del permesso"
        firstDayOfWeek="mon"
        minValue={aData(min)}
        maxValue={aData(max)}
        focusedValue={vista}
        onFocusChange={imposta}
        value={aData(giorno)}
        onChange={(d) => scegli(aGiorno(d))}
        isDateUnavailable={(d) => indisponibile(aGiorno(d), p)}
      >
        <Calendar.Header>
          <Calendar.Heading />
          <Calendar.NavButton slot="previous" />
          <Calendar.NavButton slot="next" />
        </Calendar.Header>
        <Calendar.Grid weekdayStyle="short">
          <Calendar.GridHeader>{(g) => <Calendar.HeaderCell>{g}</Calendar.HeaderCell>}</Calendar.GridHeader>
          <Calendar.GridBody>
            {(d) => {
              const g = aGiorno(d)
              return (
                <Calendar.Cell date={d} ref={descrivi(motivo(g, p))}>
                  {({ formattedDate }) => (
                    <>
                      {formattedDate}
                      {occupato(g, p) && eLavorativo(g) && <Calendar.CellIndicator />}
                    </>
                  )}
                </Calendar.Cell>
              )
            }}
          </Calendar.GridBody>
        </Calendar.Grid>
      </Calendar>
      <Legenda mese={mese} {...p} />
      <div
        aria-hidden
        className="calendario-fermo__resto"
        style={{ '--settimane': 6 - getWeeksInMonth(vista, 'it-IT', 'mon'), '--righe': legendaPiuLunga(min, max, p) - righe } as CSSProperties}
      />
    </div>
  )
}

