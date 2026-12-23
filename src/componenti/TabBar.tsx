import { Calendar, FileText, House, Person } from '@gravity-ui/icons'
import { usePercorso } from '../stato/percorso'
import { Collegamento } from './Collegamento'

const VOCI = [
  { verso: '/home', nome: 'Home', Icona: House },
  { verso: '/assenze', nome: 'Assenze', Icona: Calendar },
  { verso: '/documenti', nome: 'Documenti', Icona: FileText },
  { verso: '/profilo', nome: 'Profilo', Icona: Person },
]

/** L’unico elemento molto stondato: galleggia sopra il contenuto, il resto dell’app sta fermo al suo posto. */
export function TabBar() {
  const percorso = usePercorso()
  const attiva = VOCI.find((v) => percorso.startsWith(v.verso))?.verso ?? '/assenze'
  return (
    <nav aria-label="Sezioni dell’app" className="testo-fermo rounded-full bg-surface p-1 shadow-surface">
      <ul className="grid grid-cols-4">
        {VOCI.map(({ verso, nome, Icona }) => {
          const qui = verso === attiva
          return (
            <li key={verso}>
              <Collegamento
                verso={verso}
                aria-current={qui ? 'page' : undefined}
                className={`group fuoco tocco flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-full text-xs ${qui ? 'font-bold' : 'text-muted'}`}
              >
                <span className={`grid h-7 w-14 place-items-center rounded-full ${qui ? 'bg-dove group-active:bg-(--dove-pressed) group-data-pressed:bg-(--dove-pressed)' : ''}`}>
                  <Icona aria-hidden width={18} height={18} />
                </span>
                {nome}
              </Collegamento>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
