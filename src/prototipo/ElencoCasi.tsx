import { Disclosure, DisclosureGroup } from '@heroui/react'
import { useStato } from '../stato/negozio'
import { apriCaso, CASI } from './casi'

/** Gli edge case già pronti, a gruppi. Ne resta aperto uno solo, così l’elenco non si allunga. */
export function ElencoCasi() {
  const { caso } = useStato()
  const gruppoAperto = CASI.find((g) => g.casi.some((c) => c.codice === caso))?.gruppo
  return (
    <DisclosureGroup defaultExpandedKeys={gruppoAperto ? [gruppoAperto] : []} className="flex flex-col divide-y divide-separator rounded-2xl bg-surface shadow-surface">
      {CASI.map(({ gruppo, casi }) => (
        <Disclosure key={gruppo} id={gruppo} className="p-1">
          <Disclosure.Heading>
            <Disclosure.Trigger className="fuoco tocco flex min-h-11 w-full items-center justify-between px-3 text-sm font-medium">
              {gruppo}
              <Disclosure.Indicator />
            </Disclosure.Trigger>
          </Disclosure.Heading>
          <Disclosure.Content>
            <ul>
              {casi.map((c) => (
                <li key={c.codice}>
                  <button
                    type="button"
                    aria-current={c.codice === caso ? 'true' : undefined}
                    onClick={() => apriCaso(c)}
                    className="fuoco tocco flex min-h-11 w-full gap-2 px-3 py-3 text-left text-sm aria-[current]:font-semibold"
                  >
                    <span className="w-11 shrink-0 text-xs leading-5 font-semibold text-muted">{/^\d/.test(c.codice) ? `EC ${c.codice}` : c.codice}</span>
                    {c.nome}
                  </button>
                  {c.codice === caso && (
                    <p className="pr-3 pb-3 pl-16 text-sm">
                      <span className="font-semibold">{c.decisione}. </span>
                      {c.soluzione}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Disclosure.Content>
        </Disclosure>
      ))}
    </DisclosureGroup>
  )
}
