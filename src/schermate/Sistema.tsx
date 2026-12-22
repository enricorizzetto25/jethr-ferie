import { Bell, Calendar, Xmark } from '@gravity-ui/icons'
import { AlertDialog } from '@heroui/react'
import { Button } from 'react-aria-components'
import { dalAl, del, periodoDi } from '../dominio/formato'
import { fineDi, inizioDi, type Assenza } from '../dominio/richieste'
import { chiudiAvviso, impostaNotifiche, useStato, type Avviso } from '../stato/negozio'
import { vai } from '../stato/percorso'

/** Quello che mostra il sistema operativo, simulato: carattere di sistema, non quello dell’app. */
export function PermessoNotifiche({ aperto, chiudi }: { aperto: boolean; chiudi: () => void }) {
  const rispondi = (si: boolean) => {
    impostaNotifiche(si ? 'attive' : 'negate')
    chiudi()
  }
  return (
    <AlertDialog.Backdrop isOpen={aperto} onOpenChange={(a) => !a && chiudi()}>
      <AlertDialog.Container placement="center">
        <AlertDialog.Dialog className="max-w-[300px] rounded-[28px] p-5 [font-family:system-ui,sans-serif]">
          <AlertDialog.Header className="items-center gap-3 text-center">
            <Bell aria-hidden width={22} height={22} />
            <AlertDialog.Heading className="text-base font-normal">
              Consentire all’app <strong>Jet HR</strong> di inviarti notifiche?
            </AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Footer className="mt-4 flex-col items-stretch gap-2">
            {[true, false].map((si) => (
              <Button
                key={String(si)}
                onPress={() => rispondi(si)}
                className="fuoco min-h-12 cursor-pointer rounded-[24px] bg-default px-4 text-sm font-medium hover:bg-default-hover"
              >
                {si ? 'Consenti' : 'Non consentire'}
              </Button>
            ))}
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  )
}

function testo(a: Assenza, esito: Avviso['esito']): { titolo: string; corpo: string } {
  const ferie = a.tipo === 'ferie'
  const quando = inizioDi(a) === fineDi(a) ? `${del(inizioDi(a))}${periodoDi(a)}` : dalAl(inizioDi(a), fineDi(a))
  const nome = ferie ? 'Ferie' : 'Permesso'
  const richiesta = `La tua richiesta di ${ferie ? 'ferie' : 'permesso'} ${quando}`
  switch (esito) {
    case 'approvata':
      return { titolo: `${nome} ${ferie ? 'approvate' : 'approvato'}`, corpo: `${richiesta} è stata approvata.` }
    case 'respinta':
      return { titolo: `${nome} ${ferie ? 'respinte' : 'respinto'}`, corpo: `${richiesta} è stata respinta. Apri per leggere il motivo.` }
    case 'annullata':
      return { titolo: 'Annullamento confermato', corpo: `${richiesta} è annullata. ${ferie ? 'I giorni sono' : 'Le ore sono'} di nuovo ${ferie ? 'liberi' : 'libere'}.` }
    case 'annullamento-negato':
      return { titolo: 'Annullamento respinto', corpo: `${ferie ? 'Le ferie' : 'Il permesso'} ${quando} ${ferie ? 'restano approvate' : 'resta approvato'}.` }
  }
}

/** N01. Dice già l’esito: chi legge può non aprire l’app. Toccandola si va alla richiesta. */
export function NotificaEsito() {
  const s = useStato()
  const r = s.avviso && s.richieste.find((x) => x.id === s.avviso!.richiesta)
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-0 z-[2147483001] p-2 pt-[max(8px,env(safe-area-inset-top))]">
      {r && s.avviso && (
        <div className="scende pointer-events-auto flex items-start gap-1 rounded-2xl bg-surface p-3 shadow-overlay">
          <Button
            className="fuoco flex flex-1 cursor-pointer items-start gap-3 rounded-xl text-left"
            onPress={() => {
              chiudiAvviso()
              vai(`/richieste/${r.id}`, { da: 'Assenze' })
            }}
          >
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-foreground text-white">
              <Calendar width={18} height={18} />
            </span>
            <span>
              <span className="block text-sm font-semibold">{testo(r.assenza, s.avviso.esito).titolo}</span>
              <span className="block text-sm">{testo(r.assenza, s.avviso.esito).corpo}</span>
            </span>
          </Button>
          <Button aria-label="Chiudi la notifica" onPress={chiudiAvviso} className="fuoco -m-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full">
            <Xmark aria-hidden width={16} height={16} />
          </Button>
        </div>
      )}
    </div>
  )
}
