import { ChevronDown } from '@gravity-ui/icons'
import { Button, Checkbox, CheckboxGroup } from '@heroui/react'
import { useState } from 'react'
import { Foglio } from '../componenti/Foglio'
import { RequestList } from '../componenti/RequestRow'
import { Schermata, Sezione } from '../componenti/Schermata'
import { StatusChip } from '../componenti/StatusChip'
import { annoDi, primoDelMese } from '../dominio/calendario'
import { mese, nomeStato } from '../dominio/formato'
import { inizioDi, type Richiesta, type Stato, type Tipo } from '../dominio/richieste'
import { richiesteTelefono, useStato } from '../stato/negozio'
import { useDrawer } from '../stato/percorso'

type Nome = 'tipo' | 'stato' | 'anno'
type Filtri = Record<Nome, string[]>
const NESSUNO: Filtri = { tipo: [], stato: [], anno: [] }

/** Restano finché l’app è aperta: tornando da un dettaglio ritrovi lo stesso elenco. */
let ultimi: Filtri = NESSUNO

const STATI: Stato[] = ['in-attesa', 'approvata', 'respinta', 'annullamento-richiesto', 'annullata']
const TITOLI: Record<Nome, string> = { tipo: 'Tipo', stato: 'Stato', anno: 'Anno' }

const nomeValore = (nome: Nome, v: string) =>
  nome === 'stato' ? nomeStato[v as Stato] : nome === 'tipo' ? (v === 'ferie' ? 'Ferie' : 'Permesso') : v

const filtra = (richieste: Richiesta[], f: Filtri) =>
  richieste.filter(
    (r) =>
      (!f.tipo.length || f.tipo.includes(r.assenza.tipo)) &&
      (!f.stato.length || f.stato.includes(r.stato)) &&
      (!f.anno.length || f.anno.includes(String(annoDi(inizioDi(r.assenza))))),
  )

function titoloVuoto(f: Filtri): string {
  const [tipo, stato] = [f.tipo.length === 1 ? (f.tipo[0] as Tipo) : null, f.stato.length === 1 ? (f.stato[0] as Stato) : null]
  const parola = stato && nomeStato[stato].toLowerCase()
  if (tipo === 'permesso') return stato ? `Nessun permesso ${parola!.replace(/a$/, (x) => (stato === 'in-attesa' ? x : 'o'))}` : 'Nessun permesso'
  if (tipo === 'ferie') return stato ? `Nessuna richiesta di ferie ${parola}` : 'Nessuna richiesta di ferie'
  return stato ? `Nessuna richiesta ${parola}` : 'Nessuna richiesta con questi filtri'
}

/** S07. Tutte le richieste, per mese, dalla più lontana nel futuro alla più vecchia. */
export function Storico() {
  const s = useStato()
  const [filtri, imposta] = useState(ultimi)
  const applica = (f: Filtri) => {
    ultimi = f
    imposta(f)
  }
  // Le bozze stanno solo in Assenze: qui c’è quello che l’HR ha ricevuto.
  const tutte = richiesteTelefono(s).filter((r) => r.stato !== 'bozza')
  const visibili = filtra(tutte, filtri).sort((a, b) => inizioDi(b.assenza).localeCompare(inizioDi(a.assenza)))
  const mesi = new Map<string, Richiesta[]>()
  for (const r of visibili) {
    const m = primoDelMese(inizioDi(r.assenza))
    mesi.set(m, [...(mesi.get(m) ?? []), r])
  }
  const anni = [...new Set(tutte.map((r) => String(annoDi(inizioDi(r.assenza)))))].sort().reverse()
  const attivi = Object.values(filtri).some((v) => v.length)
  const valori: Record<Nome, string[]> = { tipo: ['ferie', 'permesso'], stato: STATI, anno: anni }

  return (
    <Schermata titolo="Storico">
      <div role="group" aria-label="Filtri" className="flex flex-wrap gap-2 pt-1 pb-3">
        {(['tipo', 'stato', 'anno'] as const).map((nome) => (
          <Filtro
            key={nome}
            nome={nome}
            valori={valori[nome]}
            scelti={filtri[nome]}
            conta={(v) => filtra(tutte, { ...filtri, [nome]: v }).length}
            applica={(v) => applica({ ...filtri, [nome]: v })}
          />
        ))}
      </div>
      <p role="status" className="sr-only">
        {visibili.length === 1 ? '1 richiesta' : `${visibili.length} richieste`}
      </p>
      {visibili.length === 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-surface">
            <p className="text-sm font-medium">{attivi ? titoloVuoto(filtri) : 'Nessuna richiesta, per ora'}</p>
            <p className="text-sm text-muted">
              {attivi ? 'Togli un filtro per vedere le altre richieste.' : 'Qui trovi tutte le richieste che mandi all’HR.'}
            </p>
          </div>
          {attivi && (
            <Button variant="outline" fullWidth onPress={() => applica(NESSUNO)}>
              Togli i filtri
            </Button>
          )}
        </div>
      ) : (
        [...mesi].map(([m, richieste], i) => (
          <Sezione key={m} titolo={mese(m)} prima={i === 0}>
            <RequestList richieste={richieste} da="Storico" />
          </Sezione>
        ))
      )}
    </Schermata>
  )
}

interface PropsFiltro {
  nome: Nome
  valori: string[]
  scelti: string[]
  conta: (v: string[]) => number
  applica: (v: string[]) => void
}

function Filtro({ nome, valori, scelti, conta, applica }: PropsFiltro) {
  const [aperto, cambia] = useDrawer(`filtro-${nome}`)
  const [prova, imposta] = useState(scelti)
  const n = conta(prova)
  const testo = scelti.length === 0 ? TITOLI[nome] : scelti.length === 1 ? nomeValore(nome, scelti[0]) : `${TITOLI[nome]}, ${scelti.length}`
  return (
    <>
      <Button
        variant="outline"
        className={scelti.length ? 'bg-dove' : ''}
        aria-label={scelti.length ? `${TITOLI[nome]}: ${scelti.map((v) => nomeValore(nome, v)).join(', ')}` : `Filtra per ${nome}`}
        onPress={() => {
          imposta(scelti)
          cambia(true)
        }}
      >
        {testo}
        <ChevronDown aria-hidden />
      </Button>
      <Foglio
        aperto={aperto}
        cambia={cambia}
        titolo={`Filtra per ${nome}`}
        piede={
          <Button
            fullWidth
            onPress={() => {
              applica(prova)
              cambia(false)
            }}
          >
            {n === 1 ? 'Mostra 1 richiesta' : `Mostra ${n} richieste`}
          </Button>
        }
      >
        <CheckboxGroup aria-label={TITOLI[nome]} value={prova} onChange={imposta} className="gap-0 rounded-2xl py-1 shadow-surface">
          {valori.map((v) => (
            <Checkbox key={v} value={v} className="w-full">
              <Checkbox.Content className="flex min-h-12 w-full items-center gap-3 px-4">
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                {nome === 'stato' ? <StatusChip stato={v as Stato} /> : <span className="text-base">{nomeValore(nome, v)}</span>}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </CheckboxGroup>
      </Foglio>
    </>
  )
}
