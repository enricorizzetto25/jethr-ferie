import { Drawer } from '@heroui/react'
import type { ReactNode, Ref } from 'react'
import { inCornice } from './ambiente'

interface Props {
  aperto: boolean
  cambia: (aperto: boolean) => void
  titolo: string
  descrizione?: ReactNode
  piede?: ReactNode
  /** Conferma: niente X, si esce con le due azioni, con Indietro o toccando fuori. */
  conferma?: boolean
  rifTitolo?: Ref<HTMLHeadingElement>
  children?: ReactNode
}

/** Ogni scelta e ogni conferma si aprono qui: Drawer di HeroUI dal basso, uguale su iOS e Android (R1). */
export function Foglio({ aperto, cambia, titolo, descrizione, piede, conferma, rifTitolo, children }: Props) {
  return (
    <Drawer.Backdrop isOpen={aperto} onOpenChange={cambia} isDismissable>
      <Drawer.Content placement="bottom">
        <Drawer.Dialog
          role={conferma ? 'alertdialog' : 'dialog'}
          style={{ '--spazio-basso': inCornice ? '16px' : 'env(safe-area-inset-bottom)' } as React.CSSProperties}
        >
          <Drawer.Handle />
          {!conferma && <Drawer.CloseTrigger aria-label="Chiudi" />}
          <Drawer.Header>
            <Drawer.Heading ref={rifTitolo} tabIndex={-1}>
              {titolo}
            </Drawer.Heading>
            {descrizione && <p className="text-base text-muted">{descrizione}</p>}
          </Drawer.Header>
          {children && <Drawer.Body>{children}</Drawer.Body>}
          {piede && <Drawer.Footer className="flex-col items-stretch">{piede}</Drawer.Footer>}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  )
}
