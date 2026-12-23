import { Button } from '@heroui/react'
import { useState } from 'react'
import { Button as Azione } from 'react-aria-components'
import { RequestCard } from '../componenti/RequestCard'
import { Schermata, Sezione } from '../componenti/Schermata'
import { StatusChip } from '../componenti/StatusChip'
import { Timeline } from '../componenti/Timeline'
import { al, data, maiuscola, numero, ore, quanto } from '../dominio/formato'
import { inizioDi } from '../dominio/richieste'
import { conto } from '../dominio/saldi'
import { contestoTelefono, impostaNotifiche, richiesteTelefono, useStato } from '../stato/negozio'
import { vai } from '../stato/percorso'
import { DettaglioRichiesta } from './DettaglioRichiesta'
import { PermessoNotifiche } from './Sistema'

/** S05. Conferma cosa è partito, cosa resta e chi deve fare la prossima mossa. */
export function RichiestaInviata({ id }: { id: string }) {
  const s = useStato()
  const [chiede, imposta] = useState(false)
  const r = richiesteTelefono(s).find((x) => x.id === id)
  // L’HR ha già risposto, o la richiesta non c’è più: la conferma di invio non serve.
  if (!r || r.stato !== 'in-attesa') return <DettaglioRichiesta id={id} />

  const c = contestoTelefono(s)
  const k = conto(c, r.assenza, r.id)
  const g = inizioDi(r.assenza) < c.oggi ? c.oggi : inizioDi(r.assenza)
  const ferie = r.assenza.tipo === 'ferie'
  const quando = `${maiuscola(al(g))}${data(g)}`
  const testo =
    k.restano < 0
      ? `${quando} vai oltre il saldo di ${quanto(r.assenza.tipo, -k.restano)}: decide l’HR.`
      : ferie
        ? `${quando} ti ${k.restano === 1 ? 'resta 1 giorno' : `restano ${numero(k.restano)} giorni`}.`
        : `${quando} ti restano ${ore(k.restano)}.`

  return (
    <Schermata
      titolo="Richiesta inviata"
      intestazione="nessuna"
      tabBar={false}
      piede={
        <>
          <Button fullWidth onPress={() => vai('/assenze', { sostituisci: true })}>
            Torna ad Assenze
          </Button>
          <Button fullWidth variant="outline" onPress={() => vai(`/richieste/${r.id}`, { sostituisci: true, da: 'Assenze' })}>
            Vedi la richiesta
          </Button>
        </>
      }
    >
      <div className="pb-5">
        <StatusChip stato={r.stato} esteso />
      </div>
      <RequestCard richiesta={r} conto={testo} />
      <Sezione titolo="Cosa succede ora">
        <Timeline richiesta={r} avvisi={s.notifiche === 'attive'} breve />
      </Sezione>
      {s.notifiche === 'da-chiedere' && (
        <section aria-labelledby="notifiche" className="mt-3 flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-surface">
          <h2 id="notifiche" className="text-sm font-medium">
            Vuoi sapere subito quando l’HR risponde?
          </h2>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button variant="outline" onPress={() => imposta(true)}>
              Attiva notifiche
            </Button>
            <Azione className="fuoco tocco-testo sottolineato text-base" onPress={() => impostaNotifiche('rimandate')}>
              Non ora
            </Azione>
          </div>
        </section>
      )}
      {s.notifiche !== 'da-chiedere' && <p className="pt-3 text-sm text-muted">Finché è in attesa puoi modificarla o annullarla.</p>}
      <PermessoNotifiche aperto={chiede} chiudi={() => imposta(false)} />
    </Schermata>
  )
}
