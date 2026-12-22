import { CircleExclamation, CircleInfo } from '@gravity-ui/icons'
import { Alert, Button } from '@heroui/react'
import { useEffect } from 'react'
import { RequestCard } from '../componenti/RequestCard'
import { Schermata, Sezione } from '../componenti/Schermata'
import { StatusChip } from '../componenti/StatusChip'
import { Timeline } from '../componenti/Timeline'
import { nominata } from '../dominio/esito'
import { giorni, ore } from '../dominio/formato'
import { fineDi, puo, quantita, type Assenza } from '../dominio/richieste'
import { annulla, apriModulo, chiediAnnullamento, moduloDa, richiesteTelefono, senzaRete, useStato } from '../stato/negozio'
import { useDrawer, vai } from '../stato/percorso'
import { giornoDi } from '../stato/tempo'
import { Conferma } from './Conferma'

/** «I 4,5 giorni tornano subito liberi», «L’ora è di nuovo libera»: articolo, verbo e genere giusti. */
function liberi(a: Assenza, quando: 'tornano' | 'sono'): string {
  const n = quantita(a)
  const ferie = a.tipo === 'ferie'
  const uno = ferie ? n <= 1 : n === 60
  const femminile = !ferie || n === 0.5
  const soggetto = ferie ? (n === 0.5 ? 'La mezza giornata' : uno ? 'Il giorno' : `I ${giorni(n)}`) : uno ? 'L’ora' : `Le ${ore(n)}`
  const verbo = quando === 'tornano' ? (uno ? 'torna subito' : 'tornano subito') : uno ? 'è di nuovo' : 'sono di nuovo'
  return `${soggetto} ${verbo} liber${femminile ? (uno ? 'a' : 'e') : uno ? 'o' : 'i'}.`
}

/** S06. Stato, giorni, cronologia. In fondo solo le azioni che hanno senso per quello stato. */
export function DettaglioRichiesta({ id }: { id: string }) {
  const s = useStato()
  const r = richiesteTelefono(s).find((x) => x.id === id)
  const [aperto, cambia] = useDrawer('conferma')
  const inAttesa = !!r && puo(r, 'annulla')
  const annullabile = !!r && puo(r, 'chiedi-annullamento') && fineDi(r.assenza) >= giornoDi(s.adesso)

  // L’HR ha risposto mentre il foglio era aperto: la domanda non vale più.
  useEffect(() => {
    if (aperto && !inAttesa && !annullabile) cambia(false)
  }, [aperto, inAttesa, annullabile, cambia])

  if (!r)
    return (
      <Schermata titolo="Richiesta">
        <p className="rounded-2xl bg-surface p-4 text-sm text-muted shadow-surface">Questa richiesta non c’è più. Torna ad Assenze per vedere le altre.</p>
      </Schermata>
    )

  const offline = senzaRete(s)
  const nome = nominata(r.assenza)
  const ferie = r.assenza.tipo === 'ferie'

  return (
    <Schermata
      titolo="Richiesta"
      piede={
        inAttesa ? (
          <>
            {offline && <p className="text-sm text-muted">Per modificarla o annullarla serve la connessione.</p>}
            <Button
              fullWidth
              variant="outline"
              isDisabled={offline}
              onPress={() => {
                apriModulo(moduloDa(r, 'modifica'))
                vai(`/richiesta/${r.assenza.tipo}`)
              }}
            >
              Modifica
            </Button>
            <Button fullWidth variant="danger-soft" isDisabled={offline} onPress={() => cambia(true)}>
              Annulla richiesta
            </Button>
          </>
        ) : annullabile ? (
          <>
            <p className="text-sm text-muted">
              {offline ? 'Per chiedere l’annullamento serve la connessione.' : 'Hai cambiato programma? Dopo l’approvazione serve la conferma dell’HR.'}
            </p>
            <Button fullWidth variant="outline" isDisabled={offline} onPress={() => cambia(true)}>
              Chiedi all’HR di annullare
            </Button>
          </>
        ) : r.stato === 'respinta' ? (
          <Button
            fullWidth
            onPress={() => {
              apriModulo(moduloDa(r, 'copia'))
              vai(`/richiesta/${r.assenza.tipo}`)
            }}
          >
            Richiedi di nuovo
          </Button>
        ) : undefined
      }
    >
      <div role="status" className="pt-2 pb-3">
        <StatusChip stato={r.stato} esteso />
      </div>
      <RequestCard richiesta={r} />

      {r.stato === 'respinta' && r.motivo && (
        <Alert status="danger" className="mt-3">
          <Alert.Indicator>
            <CircleExclamation width={16} height={16} />
          </Alert.Indicator>
          <Alert.Content>
            <Alert.Title>Motivo dell’HR</Alert.Title>
            <Alert.Description>{r.motivo}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {r.stato === 'annullamento-richiesto' && (
        <Nota titolo={ferie ? 'Le ferie restano approvate' : 'Il permesso resta approvato'} testo="Vale finché l’HR non conferma l’annullamento." />
      )}
      {r.stato === 'annullata' && <p className="pt-3 text-sm">{liberi(r.assenza, 'sono')}</p>}

      <Sezione titolo="Cronologia">
        <Timeline richiesta={r} avvisi={s.notifiche === 'attive'} />
      </Sezione>
      {r.nota && (
        <Sezione titolo="La tua nota">
          <p className="rounded-2xl bg-surface p-4 text-sm whitespace-pre-line shadow-surface">{r.nota}</p>
        </Sezione>
      )}

      <Conferma
        aperto={aperto && (inAttesa || annullabile)}
        cambia={cambia}
        titolo={inAttesa ? 'Annullare la richiesta?' : 'Chiedere di annullare?'}
        testo={
          inAttesa
            ? `${nome}. ${liberi(r.assenza, 'tornano')}`
            : `${nome}. ${ferie ? 'Restano approvate' : 'Resta approvato'} finché l’HR non conferma.`
        }
        azione={inAttesa ? 'Annulla richiesta' : 'Chiedi all’HR di annullare'}
        distruttiva={inAttesa}
        conferma={() => (inAttesa ? annulla(r.id) : chiediAnnullamento(r.id))}
      />
    </Schermata>
  )
}

const Nota = ({ titolo, testo }: { titolo: string; testo: string }) => (
  <Alert className="mt-3">
    <Alert.Indicator>
      <CircleInfo width={16} height={16} />
    </Alert.Indicator>
    <Alert.Content>
      <Alert.Title>{titolo}</Alert.Title>
      <Alert.Description>{testo}</Alert.Description>
    </Alert.Content>
  </Alert>
)
