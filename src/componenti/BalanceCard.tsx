import { ChevronRight } from '@gravity-ui/icons'
import type { Tipo } from '../dominio/richieste'
import { Collegamento } from './Collegamento'
import { Quantita } from './Quantita'

/** Saldo di oggi. Lime solo se c’è qualcosa da usare: a zero o sotto il riquadro resta bianco. */
export function BalanceCard({ tipo, saldo, nota }: { tipo: Tipo; saldo: number; nota: string }) {
  const pieno = saldo > 0
  return (
    <Collegamento
      verso={`/saldo/${tipo === 'ferie' ? 'ferie' : 'permessi'}`}
      da="Assenze"
      className={`fuoco tocco flex flex-col gap-1 rounded-2xl p-4 ${pieno ? 'tocco--lime' : 'tocco--bianco shadow-surface'}`}
    >
      <span className="flex items-center justify-between text-sm font-medium">
        {tipo === 'ferie' ? 'Ferie' : 'Permessi'}
        <ChevronRight aria-hidden width={16} height={16} />
      </span>
      <span className="py-1">
        <Quantita tipo={tipo} n={saldo} />
      </span>
      <span className="text-xs">{nota}</span>
    </Collegamento>
  )
}
