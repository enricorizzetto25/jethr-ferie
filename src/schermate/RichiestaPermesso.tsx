import { Calendar, ChevronDown, CircleInfo } from '@gravity-ui/icons'
import { Alert, Button, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Button as Campo } from 'react-aria-components'
import { HoursPreview } from '../componenti/DayPreview'
import { Foglio } from '../componenti/Foglio'
import type { Giorno } from '../dominio/calendario'
import { dataConGiorno, maiuscola, orario } from '../dominio/formato'
import { fini, inizi, minutiLavorativi, MINUTI_GIORNATA, ORARIO, type Fascia, type Minuti } from '../dominio/orario'
import { occupateIl } from '../dominio/richieste'
import { apriModulo, cambiaModulo, contestoTelefono, richiesteTelefono, useStato, type ModuloPermesso } from '../stato/negozio'
import { useDrawer, vai } from '../stato/percorso'
import { CalendarioGiorno } from './Calendario'
import { SchermataModulo } from './Modulo'

/** Cambiando giorno o inizio, si tiene solo quello che è ancora possibile. */
function aggiusta(m: ModuloPermesso, parte: Partial<ModuloPermesso>, occupate: readonly Fascia[]) {
  const nuovo = { ...m, ...parte }
  const da = nuovo.da !== undefined && inizi(occupate).includes(nuovo.da) ? nuovo.da : undefined
  const a = da !== undefined && nuovo.a !== undefined && fini(da, occupate).includes(nuovo.a) ? nuovo.a : undefined
  cambiaModulo({ giorno: nuovo.giorno, da, a })
  return { da, a }
}

/** S04. Un giorno, due orari. Le scelte si aprono in un drawer con bersagli grandi (R1). */
export function RichiestaPermesso() {
  const s = useStato()
  const c = contestoTelefono(s)
  const richieste = richiesteTelefono(s)
  const [apertoGiorno, cambiaGiorno] = useDrawer('giorno')
  const [apertoOra, cambiaOra] = useDrawer('orario')
  const [passo, imposta] = useState<'da' | 'a'>('da')
  const titolo = useRef<HTMLHeadingElement>(null)

  // Passando da Dalle ad Alle il foglio è lo stesso: il lettore di schermo legge la nuova domanda.
  useEffect(() => {
    if (apertoOra) titolo.current?.focus()
  }, [apertoOra, passo])

  return (
    <SchermataModulo tipo="permesso">
      {(m) => {
        const occupate = occupateIl(m.giorno, richieste, m.modifica)
        const apri = (p: 'da' | 'a') => {
          imposta(p)
          cambiaOra(true)
        }
        const scegliOra = (t: Minuti) => {
          if (passo === 'a') {
            cambiaModulo({ a: t })
            cambiaOra(false)
          } else if (aggiusta(m, { da: t }, occupate).a !== undefined) cambiaOra(false)
          else imposta('a')
        }
        const fascia = m.da !== undefined && m.a !== undefined ? { da: m.da, a: m.a } : undefined
        const intera = !!fascia && minutiLavorativi(fascia) === MINUTI_GIORNATA
        return (
          <div className="flex flex-col gap-3">
            <CampoDrawer etichetta="Giorno" valore={dataConGiorno(m.giorno, true)} icona={<Calendar aria-hidden />} apri={() => cambiaGiorno(true)} />
            <div className="grid grid-cols-2 gap-3">
              <CampoDrawer etichetta="Dalle" valore={m.da !== undefined ? orario(m.da) : undefined} icona={<ChevronDown aria-hidden />} apri={() => apri('da')} />
              <CampoDrawer
                etichetta="Alle"
                valore={m.a !== undefined ? orario(m.a) : undefined}
                icona={<ChevronDown aria-hidden />}
                // Senza un inizio la fine non ha senso: si parte dalla prima domanda.
                apri={() => apri(m.da === undefined ? 'da' : 'a')}
              />
            </div>

            <section aria-label="La tua giornata" className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-surface">
              <p className="flex flex-wrap justify-between gap-x-3 text-sm font-medium">
                <span>La tua giornata</span>
                <span>{fascia ? `${orario(fascia.da)}-${orario(fascia.a)}` : 'orario 9:00-18:00'}</span>
              </p>
              <HoursPreview fascia={fascia} occupate={occupate} />
              {occupate.length > 0 && (
                <p className="text-xs text-muted">
                  Già richieste: {occupate.map((o) => `${orario(o.da)}-${orario(o.a)}`).join(', ')}
                </p>
              )}
            </section>

            {intera && (
              <Alert className="flex-wrap">
                <Alert.Indicator>
                  <CircleInfo width={16} height={16} />
                </Alert.Indicator>
                <Alert.Content className="basis-40">
                  <Alert.Title>È una giornata intera</Alert.Title>
                  <Alert.Description>Puoi chiedere 1 giorno di ferie e tenere le ore di permesso.</Alert.Description>
                </Alert.Content>
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-6 shrink-0"
                  onPress={() => {
                    apriModulo({ tipo: 'ferie', inizio: m.giorno, fine: m.giorno, primo: 'intera', ultimo: 'intera', nota: m.nota, toccato: true, modifica: m.modifica })
                    vai('/richiesta/ferie', { sostituisci: true })
                  }}
                >
                  Passa a ferie
                </Button>
              </Alert>
            )}

            <Foglio aperto={apertoGiorno} cambia={cambiaGiorno} titolo="Che giorno?" descrizione="Un permesso vale per un giorno solo.">
              <CalendarioGiorno
                oggi={c.oggi}
                richieste={richieste}
                esclusa={m.modifica}
                giorno={m.giorno}
                scegli={(giorno: Giorno) => {
                  aggiusta(m, { giorno }, occupateIl(giorno, richieste, m.modifica))
                  cambiaGiorno(false)
                }}
              />
            </Foglio>

            <Foglio
              aperto={apertoOra}
              cambia={cambiaOra}
              rifTitolo={titolo}
              titolo={passo === 'da' ? 'Da che ora?' : 'Fino a che ora?'}
              descrizione={`${maiuscola(dataConGiorno(m.giorno))}, ${passo === 'da' ? 'orario 9:00-18:00' : `dalle ${orario(m.da ?? 0)}`}`}
            >
              <Orari
                valori={passo === 'da' ? inizi(occupate) : m.da !== undefined ? fini(m.da, occupate) : []}
                scelto={passo === 'da' ? m.da : m.a}
                scegli={scegliOra}
                fine={passo === 'a'}
              />
            </Foglio>
          </div>
        )
      }}
    </SchermataModulo>
  )
}

function CampoDrawer({ etichetta, valore, icona, apri }: { etichetta: string; valore?: string; icona: ReactNode; apri: () => void }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-e`} className="text-sm font-medium">
        {etichetta}
      </span>
      <Campo
        id={`${id}-v`}
        aria-labelledby={`${id}-e ${id}-v`}
        aria-haspopup="dialog"
        onPress={apri}
        className="fuoco flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-field border border-field-border bg-field px-3 text-left text-base"
      >
        <span className={valore ? '' : 'text-muted'}>{valore ?? 'Scegli'}</span>
        {icona}
      </Campo>
    </div>
  )
}

interface PropsOrari {
  valori: Minuti[]
  scelto?: Minuti
  scegli: (t: Minuti) => void
  fine: boolean
}

function Orari({ valori, scelto, scegli, fine }: PropsOrari) {
  const dentro = (f: Fascia) => valori.filter((t) => (fine ? t > f.da && t <= f.a : t >= f.da && t < f.a))
  return (
    <div className="flex flex-col gap-4">
      {(['mattina', 'pomeriggio'] as const).map((nome) => {
        const orari = dentro(ORARIO[nome])
        if (!orari.length) return null
        return (
          <section key={nome} className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">{maiuscola(nome)}</h3>
            <ToggleButtonGroup
              aria-label={maiuscola(nome)}
              isDetached
              selectionMode="single"
              selectedKeys={scelto === undefined ? [] : [String(scelto)]}
              // Toccare l’orario già scelto lo conferma: il gruppo lo segnalerebbe come selezione vuota.
              onSelectionChange={(k) => scegli(k.size ? Number([...k][0]) : scelto!)}
              className="griglia-orari"
            >
              {orari.map((t) => (
                <ToggleButton key={t} id={String(t)} className="orario">
                  {orario(t)}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </section>
        )
      })}
    </div>
  )
}

