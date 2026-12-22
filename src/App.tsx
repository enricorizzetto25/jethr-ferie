import { Toast, toast } from '@heroui/react'
import { useEffect, useRef } from 'react'
import { I18nProvider } from 'react-aria-components'
import { inCornice } from './componenti/ambiente'
import { HomeIndicator } from './componenti/HomeIndicator'
import { periodoDi } from './dominio/formato'
import { aggiorna, apriModulo, assenzaDi, negozio, useStato } from './stato/negozio'
import { leggiPercorso, useChiudiDrawerAllAvvio, usePercorso, vai } from './stato/percorso'
import { Assenze } from './schermate/Assenze'
import { DettaglioRichiesta } from './schermate/DettaglioRichiesta'
import { DettaglioSaldo } from './schermate/DettaglioSaldo'
import { FuoriSfida } from './schermate/FuoriSfida'
import { RichiestaFerie } from './schermate/RichiestaFerie'
import { RichiestaInviata } from './schermate/RichiestaInviata'
import { RichiestaPermesso } from './schermate/RichiestaPermesso'
import { NotificaEsito } from './schermate/Sistema'
import { Storico } from './schermate/Storico'

/** L’app dei dipendenti. Un percorso per schermata, con i codici usati in Figma. */
function schermata(percorso: string) {
  const [, radice, id] = percorso.split('/')
  switch (radice) {
    case 'richiesta':
      return id === 'permesso' ? <RichiestaPermesso /> : <RichiestaFerie /> // S04, S03
    case 'inviata':
      return <RichiestaInviata id={id} /> // S05
    case 'richieste':
      return <DettaglioRichiesta id={id} /> // S06
    case 'storico':
      return <Storico /> // S07
    case 'saldo':
      return <DettaglioSaldo tipo={id === 'permessi' ? 'permesso' : 'ferie'} /> // S08
    case 'home':
      return <FuoriSfida titolo="Home" />
    case 'documenti':
      return <FuoriSfida titolo="Documenti" />
    case 'profilo':
      return <FuoriSfida titolo="Profilo" />
    default:
      return <Assenze /> // S01, S02
  }
}

const eModulo = (p: string) => p.startsWith('/richiesta/')

/**
 * EC 23: chi esce dal form non risponde a nessuna domanda. Se aveva scelto qualcosa,
 * un messaggio permette di riprendere. Resta finché serve o finché si apre un’altra schermata (WCAG 2.2.1).
 */
function useRiprendi(percorso: string, destinazione: string | null) {
  const mostrato = useRef<string | null>(null)
  useEffect(() => {
    // La cornice sta per aprire un’altra schermata: si decide quando ci si arriva.
    if (negozio.stato.destinazione) return
    const { modulo, invio } = negozio.stato
    if (eModulo(percorso)) {
      mostrato.current = null
      return
    }
    if (!modulo || invio) return
    if (!modulo.toccato || modulo.bozza || (mostrato.current && mostrato.current !== percorso)) {
      mostrato.current = null
      apriModulo(null)
      return
    }
    mostrato.current = percorso
    const assenza = assenzaDi(modulo)
    let attivo = true
    const id = toast('Richiesta non inviata', {
      description: assenza ? periodoDi(assenza, true) : modulo.tipo === 'ferie' ? 'Ferie' : 'Permesso',
      timeout: 0,
      indicator: null,
      actionProps: {
        children: 'Riprendi',
        variant: 'outline',
        onPress: () => vai(`/richiesta/${modulo.tipo}`),
      },
      // Chiuso dalla persona, non dal cambio di schermata: la richiesta si lascia andare.
      onClose: () => attivo && !eModulo(leggiPercorso()) && apriModulo(null),
    })
    return () => {
      attivo = false
      toast.close(id)
    }
  }, [percorso, destinazione])
}

export function App() {
  const percorso = usePercorso()
  const { testo, scenario, destinazione, giro } = useStato()
  useChiudiDrawerAllAvvio()
  useRiprendi(percorso, destinazione)

  // Lo scheletro si vede solo alla prima apertura: tornando ad Assenze i dati ci sono già.
  useEffect(() => void aggiorna(), [])

  // La cornice può aprire una schermata precisa, per esempio un edge case.
  useEffect(() => {
    if (!destinazione || !negozio.stato.destinazione) return
    vai(destinazione)
    negozio.cambia({ destinazione: null })
  }, [destinazione])

  useEffect(() => {
    document.documentElement.style.setProperty('--scala-testo', String(testo / 100))
    document.documentElement.toggleAttribute('data-testo-grande', testo > 130)
  }, [testo])

  return (
    <I18nProvider locale="it-IT">
      <div className="h-full" key={`${scenario}${giro}${percorso}`}>{schermata(percorso)}</div>
      <NotificaEsito />
      <Toast.Provider placement="bottom" />
      {inCornice && <HomeIndicator />}
    </I18nProvider>
  )
}
