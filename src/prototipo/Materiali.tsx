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

/** Su un computer: la presentazione in evidenza e, sotto, i file su due colonne. */
export function Materiali() {
  return (
    <nav aria-labelledby="materiali" className="materiali">
      <h2 id="materiali" className="dati dati-sm pb-3">
        Materiali
      </h2>
      <Esterno url={PRESENTAZIONE.url} className={buttonVariants({ fullWidth: true, className: 'no-underline' })}>
        {PRESENTAZIONE.nome}
        <Freccia />
      </Esterno>
      <ul className="grid grid-cols-2 gap-x-2 pt-2">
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
