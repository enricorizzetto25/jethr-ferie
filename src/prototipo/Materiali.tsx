import { buttonVariants, Link } from '@heroui/react'
import type { ReactNode } from 'react'
import { FILE, PRESENTAZIONE } from './indirizzi'

/** Si apre in un’altra scheda, così il prototipo resta dov’era: la freccia lo dice a chi vede, il testo a chi ascolta. */
function Esterno({ url, className, children }: { url: string; className: string; children: ReactNode }) {
  return (
    <Link href={url} target="_blank" rel="noreferrer" className={className}>
      {children}
      <span className="sr-only">, si apre in una nuova scheda</span>
    </Link>
  )
}

const Freccia = () => <Link.Icon aria-hidden className="freccia-esterna" />

/** Su un computer: sempre in alto, con la presentazione in evidenza. */
export function BarraMateriali() {
  return (
    <nav aria-label="Materiali">
      <ul className="materiali">
        {FILE.map((m) => (
          <li key={m.nome}>
            <Esterno url={m.url} className="materiale fuoco tocco">
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <span className="sottolineato">{m.nome}</span>
                <Freccia />
              </span>
              <span className="text-xs text-muted">{m.dove}</span>
            </Esterno>
          </li>
        ))}
        <li>
          <Esterno url={PRESENTAZIONE.url} className={buttonVariants({ className: 'no-underline' })}>
            {PRESENTAZIONE.nome}
            <Freccia />
          </Esterno>
        </li>
      </ul>
    </nav>
  )
}

/** Su un telefono: un elenco nel foglio, con cosa c’è in ogni file. */
export function ElencoMateriali() {
  return (
    <ul className="lista">
      {[PRESENTAZIONE, ...FILE].map((m) => (
        <li key={m.nome}>
          <Esterno url={m.url} className="fuoco tocco block w-full px-3 py-2.5 no-underline">
            <span className="flex items-center justify-between gap-3">
              <span className="text-base font-semibold">{m.nome}</span>
              <span className="flex items-center gap-1.5 text-sm">
                {m.dove}
                <Freccia />
              </span>
            </span>
            <span className="block text-sm text-muted">{m.cosa}</span>
          </Esterno>
        </li>
      ))}
    </ul>
  )
}
