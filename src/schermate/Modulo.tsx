import { Spinner, Button, FieldError, Label, TextArea, TextField } from '@heroui/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button as Azione } from 'react-aria-components'
import { Schermata } from '../componenti/Schermata'
import { nominata, valuta, type Esito } from '../dominio/esito'
import { inizioDi } from '../dominio/richieste'
import {
  apriModulo,
  assenzaDi,
  cambiaModulo,
  contestoTelefono,
  eliminaBozza,
  invia,
  moduloVuoto,
  richiesteTelefono,
  senzaRete,
  useStato,
  type Modulo,
} from '../stato/negozio'
import { indietro, vai } from '../stato/percorso'
import { Riepilogo } from './Riepilogo'

/**
 * Parte comune di S03 e S04: titolo con Annulla, contenuto, nota, riepilogo fisso sopra l’invio.
 * Una schermata sola: si sceglie, si legge il conto, si invia (niente passo di conferma).
 */
export function SchermataModulo<T extends Modulo['tipo']>({
  tipo,
  aMeta,
  children,
}: {
  tipo: T
  aMeta?: boolean
  children: (modulo: Extract<Modulo, { tipo: T }>, esito: Esito) => ReactNode
}) {
  const s = useStato()
  const [mancaNota, segnalaNota] = useState(false)
  const nota = useRef<HTMLTextAreaElement>(null)
  const vivo = useRef(true)
  const { invio } = s
  const modulo = s.modulo?.tipo === tipo ? (s.modulo as Extract<Modulo, { tipo: T }>) : null

  // Arrivo diretto da un link: il form parte vuoto.
  useEffect(() => {
    if (!modulo) apriModulo(moduloVuoto(tipo))
  }, [modulo, tipo])
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])

  if (!modulo) return null

  const c = contestoTelefono(s)
  const richieste = richiesteTelefono(s)
  const assenza = assenzaDi(modulo)
  const originale = richieste.find((r) => r.id === modulo.modifica)
  const superata = originale && originale.stato !== 'in-attesa' && !invio
  const passata = !!assenza && inizioDi(assenza) < c.oggi
  const serveNota = passata && !modulo.nota.trim()
  const esito: Esito = superata
    ? {
        tono: 'danger',
        titolo: originale.stato === 'respinta' ? 'L’HR ha appena respinto la richiesta' : 'L’HR ha appena approvato la richiesta',
        testo: originale.stato === 'respinta' ? 'Torna indietro per leggere il motivo.' : 'Per cambiare le date chiedi all’HR di annullarla.',
        inviabile: false,
        giorniInConflitto: [],
      }
    : valuta({
        assenza,
        tipo,
        c,
        richieste,
        esclusa: modulo.modifica ?? modulo.bozza,
        senzaRete: senzaRete(s),
        inBozza: !!modulo.bozza,
        aMeta,
      })

  const manda = async () => {
    if (invio) return
    if (serveNota) {
      segnalaNota(true)
      nota.current?.focus()
      return
    }
    const risposta = await invia()
    if (risposta.esito !== 'inviata') return
    if (vivo.current) vai(`/inviata/${risposta.id}`, { sostituisci: true })
    apriModulo(null)
  }

  return (
    <Schermata
      titolo={tipo === 'ferie' ? 'Richiesta ferie' : 'Richiesta permesso'}
      intestazione={invio ? 'solo-titolo' : 'annulla'}
      tabBar={false}
      destra={
        modulo.bozza &&
        !invio && (
          <Azione
            className="fuoco tocco-testo sottolineato -mr-2 text-base"
            onPress={() => {
              eliminaBozza(modulo.bozza!)
              indietro()
            }}
          >
            Elimina
          </Azione>
        )
      }
      piede={
        <>
          <Riepilogo esito={esito} />
          <Button fullWidth isDisabled={!esito.inviabile} isPending={invio} onPress={manda} aria-describedby="riepilogo">
            {invio ? (
              <>
                <Spinner color="current" size="sm" />
                Invio in corso
              </>
            ) : (
              'Invia richiesta'
            )}
          </Button>
        </>
      }
    >
      <fieldset disabled={invio} className="contents">
        <legend className="sr-only">{tipo === 'ferie' ? 'Giorni e nota' : 'Giorno, orario e nota'}</legend>
        {originale && !superata && <p className="pb-3 text-sm text-muted">Quando invii, sostituisce la richiesta di {nominata(originale.assenza).toLowerCase()}.</p>}
        {children(modulo, esito)}
        <TextField
          className="pt-3"
          value={modulo.nota}
          onChange={(v) => {
            cambiaModulo({ nota: v })
            if (v.trim()) segnalaNota(false)
          }}
          isInvalid={mancaNota && serveNota}
          isRequired={passata}
          validationBehavior="aria"
          maxLength={300}
        >
          <Label>Nota per l’HR {passata ? '(obbligatoria)' : '(facoltativa)'}</Label>
          <TextArea ref={nota} rows={1} placeholder="Scrivi una nota" />
          <FieldError>Scrivi una nota: spiega all’HR perché la chiedi ora.</FieldError>
        </TextField>
      </fieldset>
    </Schermata>
  )
}
