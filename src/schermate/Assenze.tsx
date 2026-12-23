import { ChevronRight, CircleExclamation, CircleInfo } from '@gravity-ui/icons'
import { Alert, Button, Skeleton } from '@heroui/react'
import { BalanceCard } from '../componenti/BalanceCard'
import { Collegamento } from '../componenti/Collegamento'
import { RequestList } from '../componenti/RequestRow'
import { Schermata, Sezione } from '../componenti/Schermata'
import { notaSaldo } from '../dominio/esito'
import { data, giorni, minutiDi, orario } from '../dominio/formato'
import { fineDi, inizioDi, type Richiesta } from '../dominio/richieste'
import { MATURAZIONE, saldoOggi } from '../dominio/saldi'
import { primoDelMeseDopo } from '../dominio/calendario'
import { aggiorna, contestoTelefono, richiesteTelefono, senzaRete, useStato } from '../stato/negozio'
import { useDrawer } from '../stato/percorso'
import { giornoDi } from '../stato/tempo'
import { NuovaRichiesta } from './NuovaRichiesta'

const inCorso = (r: Richiesta, oggi: string) =>
  r.stato === 'bozza' || r.stato === 'in-attesa' || r.stato === 'annullamento-richiesto' || (r.stato === 'approvata' && fineDi(r.assenza) >= oggi)

const crescente = (a: Richiesta, b: Richiesta) => inizioDi(a.assenza).localeCompare(inizioDi(b.assenza))

export function Assenze() {
  const s = useStato()
  const [nuova, cambiaNuova] = useDrawer('nuova-richiesta')
  const c = contestoTelefono(s)
  const richieste = richiesteTelefono(s)
  const attive = richieste.filter((r) => inCorso(r, c.oggi)).sort(crescente)
  const altre = richieste.filter((r) => !inCorso(r, c.oggi)).sort((a, b) => crescente(b, a))
  const offline = senzaRete(s)
  const errore = s.rete === 'errore' && !s.caricamento
  const vecchi = s.caricamento || errore
  const ora = orario(minutiDi(s.aggiornato))
  const quando = giornoDi(s.aggiornato) === c.oggi ? `alle ${ora}` : `il ${data(giornoDi(s.aggiornato))} alle ${ora}`

  return (
    <Schermata
      titolo="Assenze"
      intestazione="grande"
      piede={
        <Button fullWidth onPress={() => cambiaNuova(true)}>
          Nuova richiesta
        </Button>
      }
    >
      <div role="status">
        {offline && (
          <Alert className="mb-5">
            <Alert.Indicator>
              <CircleInfo width={16} height={16} />
            </Alert.Indicator>
            <Alert.Content>
              <Alert.Title>Sei offline</Alert.Title>
              <Alert.Description>
                Saldi e richieste aggiornati {quando}
                {giornoDi(s.aggiornato) === c.oggi && ' di oggi'}.
              </Alert.Description>
            </Alert.Content>
          </Alert>
        )}
        {errore && (
          <Alert status="danger" className="mb-5">
            <Alert.Indicator>
              <CircleExclamation width={16} height={16} />
            </Alert.Indicator>
            <Alert.Content>
              <Alert.Title>Non riusciamo ad aggiornare le richieste</Alert.Title>
              <Alert.Description>Controlla la connessione e riprova.</Alert.Description>
            </Alert.Content>
            <Button variant="danger" size="sm" onPress={() => void aggiorna()}>
              Riprova
            </Button>
          </Alert>
        )}
      </div>

      <Sezione titolo="Saldo di oggi" prima>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(calc(9.5rem*min(var(--scala-testo,1),1.6)),1fr))] gap-3">
          {(['ferie', 'permesso'] as const).map((tipo) => (
            <BalanceCard key={tipo} tipo={tipo} saldo={saldoOggi(c, tipo)} nota={vecchi ? `Aggiornato ${quando}` : notaSaldo(c, tipo)} />
          ))}
        </div>
      </Sezione>

      {s.caricamento ? (
        <div aria-busy="true">
          <p className="sr-only" role="status">
            Aggiorno le richieste
          </p>
          <Attesa titolo="Richieste in corso" righe={2} />
          <Attesa titolo="Ultime richieste" righe={3} />
        </div>
      ) : richieste.length === 0 ? (
        <Sezione titolo="Richieste">
          <div className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-surface">
            <p className="text-sm font-medium">Nessuna richiesta, per ora</p>
            <p className="text-sm text-muted">
              Il {data(primoDelMeseDopo(c.oggi))} maturi {giorni(MATURAZIONE.ferie)} di ferie e {MATURAZIONE.permesso / 60} ore di permesso.
              Puoi già chiedere ferie per i prossimi mesi: contiamo il saldo che avrai in quella data.
            </p>
          </div>
        </Sezione>
      ) : (
        <>
          {attive.length > 0 && (
            <Sezione titolo="Richieste in corso">
              <RequestList richieste={attive} da="Assenze" />
            </Sezione>
          )}
          {altre.length > 0 && (
            <Sezione
              titolo="Ultime richieste"
              azione={
                <Collegamento verso="/storico" da="Assenze" className="fuoco tocco-testo sottolineato -my-2.5 gap-1.5 pr-1 text-base">
                  Vedi tutte
                  <ChevronRight aria-hidden width={16} height={16} />
                </Collegamento>
              }
            >
              <RequestList richieste={altre.slice(0, 3)} da="Assenze" />
            </Sezione>
          )}
        </>
      )}
      <NuovaRichiesta aperto={nuova} cambia={cambiaNuova} />
    </Schermata>
  )
}

function Attesa({ titolo, righe }: { titolo: string; righe: number }) {
  return (
    <Sezione titolo={titolo}>
      <div aria-hidden className="flex flex-col gap-4 rounded-2xl bg-surface p-4 shadow-surface">
        {Array.from({ length: righe }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-3 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        ))}
      </div>
    </Sezione>
  )
}
