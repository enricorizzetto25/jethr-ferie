import { Button, Disclosure, FieldError, Label, TextArea, TextField, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { useId, useState, type ReactNode } from 'react'
import { Button as Azione } from 'react-aria-components'
import { StatusChip } from '../componenti/StatusChip'
import { al, data, dataConGiorno, dettaglio, maiuscola, minutiDi, orario, quanto, titolo } from '../dominio/formato'
import { inizioDi, type Richiesta } from '../dominio/richieste'
import { conto } from '../dominio/saldi'
import {
  avantiUnGiorno,
  avantiUnMese,
  azioneHR,
  cambiaRete,
  contestoHR,
  impostaTesto,
  provaSelettore,
  riparti,
  useStato,
  type Rete,
  type Selettore,
  type Testo,
} from '../stato/negozio'
import { giornoDi } from '../stato/tempo'
import { apriCaso, CASI, type Caso } from './casi'

/** Resta quella che vince: poi questo blocco e le altre due si tolgono. */
const PROVE: [Selettore, string][] = [
  ['sistema', 'A. Ruote di sistema'],
  ['ruote', 'B. P1 del Crazy 8'],
  ['elenco', 'C. Elenco con la durata'],
]

/**
 * Il lato che il brief non chiede di disegnare, ma senza il quale lo stato di una richiesta non cambia mai.
 * Contenuti e testi sono quelli di HR01 in Figma; qui serve a far succedere le cose.
 */
export function SimulaHR() {
  const s = useStato()
  const daDecidere = s.richieste.filter((r) => r.stato === 'in-attesa' || r.stato === 'annullamento-richiesto')
  const oggi = giornoDi(s.adesso)
  const apri = (c: Caso) => {
    apriCaso(c)
  }
  return (
    <div className="flex flex-col gap-6">
      <Blocco titolo="Scelta dell’ora, tre prove" nota="Apri una prova e tocca Dalle o Alle. Si parte sempre da un permesso vuoto.">
        <div className="flex flex-col gap-2">
          {PROVE.map(([v, nome]) => (
            <Button
              key={v}
              variant="outline"
              fullWidth
              className="justify-between"
              onPress={() => provaSelettore(v)}
            >
              {nome}
              {s.selettore === v && <span className="text-xs text-muted">in uso</span>}
            </Button>
          ))}
        </div>
      </Blocco>

      <Blocco titolo="Richieste da approvare" nota={daDecidere.length === 1 ? '1 in attesa' : `${daDecidere.length} in attesa`}>
        {daDecidere.length === 0 ? (
          <p className="text-sm text-muted">Niente da decidere. Invia una richiesta dal telefono e la trovi qui.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {daDecidere.map((r) => (
              <Decisione key={r.id} richiesta={r} />
            ))}
          </ul>
        )}
      </Blocco>

      <Blocco titolo="Data e ora" nota={`${maiuscola(dataConGiorno(oggi, true))}, ${orario(minutiDi(s.adesso))}`}>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onPress={avantiUnGiorno}>
            Avanti di un giorno
          </Button>
          <Button variant="outline" size="sm" onPress={avantiUnMese}>
            Al 1° del mese
          </Button>
        </div>
      </Blocco>

      <Blocco titolo="Telefono">
        <Scelta<Rete>
          nome="Connessione"
          valore={s.rete}
          opzioni={[
            ['buona', 'Buona'],
            ['lenta', 'Lenta'],
            ['errore', 'Errore'],
            ['assente', 'Assente'],
          ]}
          cambia={cambiaRete}
        />
        <Scelta<string>
          nome="Dimensione del testo"
          valore={String(s.testo)}
          opzioni={[
            ['100', '100%'],
            ['130', '130%'],
            ['200', '200%'],
          ]}
          cambia={(v) => impostaTesto(Number(v) as Testo)}
        />
      </Blocco>

      <Blocco titolo="Vai a un edge case" nota="Ognuno riparte da uno scenario pulito. I codici sono quelli del file Figma.">
        <div className="flex flex-col divide-y divide-separator rounded-2xl bg-surface shadow-surface">
          {CASI.map(({ gruppo, casi }) => (
            <Disclosure key={gruppo}>
              <Disclosure.Heading>
                <Disclosure.Trigger className="flex min-h-12 w-full items-center justify-between rounded-2xl px-4 text-sm font-medium">
                  {gruppo}
                  <Disclosure.Indicator />
                </Disclosure.Trigger>
              </Disclosure.Heading>
              <Disclosure.Content>
                <ul className="pb-2">
                  {casi.map((c) => (
                    <li key={c.codice}>
                      <button
                        type="button"
                        onClick={() => apri(c)}
                        className="fuoco flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-4 text-left text-sm hover:bg-default"
                      >
                        <span className="w-11 shrink-0 text-xs font-semibold text-muted">{/^\d/.test(c.codice) ? `EC ${c.codice}` : c.codice}</span>
                        {c.nome}
                      </button>
                    </li>
                  ))}
                </ul>
              </Disclosure.Content>
            </Disclosure>
          ))}
        </div>
      </Blocco>

      <Button
        variant="outline"
        fullWidth
        onPress={() => {
          riparti()
        }}
      >
        Ricomincia da capo
      </Button>
    </div>
  )
}

function Blocco({ titolo, nota, children }: { titolo: string; nota?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="titolo-sezione">{titolo}</h3>
        {nota && <p className="text-sm text-muted">{nota}</p>}
      </div>
      {children}
    </section>
  )
}

function Scelta<T extends string>({ nome, valore, opzioni, cambia }: { nome: string; valore: T; opzioni: [T, string][]; cambia: (v: T) => void }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <p id={id} className="text-sm text-muted">
        {nome}
      </p>
      <ToggleButtonGroup
        aria-labelledby={id}
        fullWidth
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[valore]}
        onSelectionChange={(k) => cambia([...k][0] as T)}
        className="neutro"
      >
        {opzioni.map(([v, testo]) => (
          <ToggleButton key={v} id={v}>
            {testo}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  )
}

function Decisione({ richiesta: r }: { richiesta: Richiesta }) {
  const s = useStato()
  const [respinge, imposta] = useState(false)
  const [motivo, scrivi] = useState('')
  const [manca, segnala] = useState(false)
  const a = r.assenza
  const oggi = giornoDi(s.adesso)
  const k = conto(contestoHR(s), a, r.id)
  const g = inizioDi(a) < oggi ? oggi : inizioDi(a)
  const vista = r.eventi.some((e) => e.tipo === 'vista')
  const annullamento = r.stato === 'annullamento-richiesto'
  const oltre = k.restano < 0

  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-surface p-4 shadow-surface">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Giulia Conti</p>
          <p className="text-sm">{titolo(a)}</p>
          <p className="text-xs text-muted">{dettaglio(a)}</p>
        </div>
        <StatusChip stato={r.stato} />
      </div>
      <dl className="flex flex-col gap-1.5 text-sm">
        {annullamento ? (
          <div>
            <dt className="text-xs text-muted">Se confermi</dt>
            <dd>Giulia torna in ufficio e il saldo resta com’era prima della richiesta.</dd>
          </div>
        ) : (
          <div>
            <dt className="text-xs text-muted">Saldo</dt>
            <dd>
              {maiuscola(al(g))}
              {data(g)} {quanto(a.tipo, k.allaData)}. {oltre ? `Se approvi, ${quanto(a.tipo, -k.restano)} in anticipo.` : `Se approvi, ${quanto(a.tipo, k.restano)}.`}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-xs text-muted">Nota di Giulia</dt>
          <dd>{r.nota ?? 'Nessuna nota'}</dd>
        </div>
      </dl>

      {annullamento ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onPress={() => azioneHR(r.id, { chi: 'hr', fa: 'conferma-annullamento' })}>
            Conferma annullamento
          </Button>
          <Button size="sm" variant="outline" onPress={() => azioneHR(r.id, { chi: 'hr', fa: 'nega-annullamento' })}>
            Respingi
          </Button>
        </div>
      ) : respinge ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (motivo.trim()) azioneHR(r.id, { chi: 'hr', fa: 'respingi', motivo })
            else segnala(true)
          }}
        >
          <TextField value={motivo} onChange={scrivi} isInvalid={manca && !motivo.trim()} validationBehavior="aria" autoFocus>
            <Label>Motivo (obbligatorio, lo leggerà Giulia)</Label>
            <TextArea rows={2} />
            <FieldError>Scrivi il motivo: Giulia lo legge nella richiesta.</FieldError>
          </TextField>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" type="submit" variant="danger">
              Respingi richiesta
            </Button>
            <Button size="sm" variant="outline" onPress={() => imposta(false)}>
              Torna indietro
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button size="sm" onPress={() => azioneHR(r.id, { chi: 'hr', fa: 'approva' })}>
            {oltre ? 'Approva in anticipo' : 'Approva'}
          </Button>
          <Button size="sm" variant="outline" onPress={() => imposta(true)}>
            Respingi
          </Button>
          {!vista && (
            <Azione className="azione-testo px-1 text-sm" onPress={() => azioneHR(r.id, { chi: 'hr', fa: 'vede' })}>
              Segna come vista
            </Azione>
          )}
        </div>
      )}
    </li>
  )
}
