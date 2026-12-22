import { Calendar, ChevronDown, CircleInfo } from '@gravity-ui/icons'
import { Alert, Button } from '@heroui/react'
import { useId, useState, type ReactNode } from 'react'
import { Button as Campo } from 'react-aria-components'
import { HoursPreview } from '../componenti/DayPreview'
import { Foglio } from '../componenti/Foglio'
import type { Giorno } from '../dominio/calendario'
import { valuta } from '../dominio/esito'
import { dataConGiorno, orario } from '../dominio/formato'
import { fini, inizi, minutiLavorativi, MINUTI_GIORNATA, type Fascia } from '../dominio/orario'
import { occupateIl } from '../dominio/richieste'
import { apriModulo, cambiaModulo, contestoTelefono, richiesteTelefono, useStato, type ModuloPermesso } from '../stato/negozio'
import { useDrawer, vai } from '../stato/percorso'
import { CalendarioGiorno } from './Calendario'
import { SchermataModulo } from './Modulo'
import { OrarioElenco } from './orario/OrarioElenco'
import { OrarioRuote } from './orario/OrarioRuote'
import { OrarioSistema } from './orario/OrarioSistema'

const SELETTORI = { sistema: OrarioSistema, ruote: OrarioRuote, elenco: OrarioElenco }

/** Cambiando giorno si tengono solo gli orari ancora liberi. */
function cambiaGiornoDi(m: ModuloPermesso, giorno: Giorno, occupate: readonly Fascia[]) {
  const da = m.da !== undefined && inizi(occupate).includes(m.da) ? m.da : undefined
  const a = da !== undefined && m.a !== undefined && fini(da, occupate).includes(m.a) ? m.a : undefined
  cambiaModulo({ giorno, da, a })
}

/** S04. Un giorno, due orari. Le scelte si aprono in un drawer con bersagli grandi (R1). */
export function RichiestaPermesso() {
  const s = useStato()
  const c = contestoTelefono(s)
  const richieste = richiesteTelefono(s)
  const [apertoGiorno, cambiaGiorno] = useDrawer('giorno')
  const [apertoOra, cambiaOra] = useDrawer('orario')
  const [parte, imposta] = useState<'da' | 'a'>('da')
  const Orario = SELETTORI[s.selettore]

  return (
    <SchermataModulo tipo="permesso">
      {(m) => {
        const occupate = occupateIl(m.giorno, richieste, m.modifica)
        const apri = (p: 'da' | 'a') => {
          imposta(p)
          cambiaOra(true)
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
                  cambiaGiornoDi(m, giorno, occupateIl(giorno, richieste, m.modifica))
                  cambiaGiorno(false)
                }}
              />
            </Foglio>

            <Orario
              aperto={apertoOra}
              cambia={cambiaOra}
              giorno={m.giorno}
              da={m.da}
              a={m.a}
              occupate={occupate}
              parte={parte}
              scegli={cambiaModulo}
              conta={(da, a) =>
                valuta({ assenza: { tipo: 'permesso', giorno: m.giorno, da, a }, tipo: 'permesso', c, richieste, esclusa: m.modifica ?? m.bozza, senzaRete: false, inBozza: false }).titolo
              }
            />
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
