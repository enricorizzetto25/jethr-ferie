import { ChevronRight } from '@gravity-ui/icons'
import type { Tipo } from '../dominio/richieste'
import { Collegamento } from './Collegamento'
import { Quantita } from './Quantita'

/**
 * Saldo di oggi: quello che resta, comprese le assenze già chieste.
 * Lime solo se c’è qualcosa da usare: a zero o sotto il riquadro resta bianco.
 * Su un telefono stretto margini e titolo si riducono, così titolo e numero stanno su una riga.
 */
export function BalanceCard({ tipo, saldo, nota }: { tipo: Tipo; saldo: number; nota: string }) {
  const ferie = tipo === 'ferie'
  const pieno = saldo > 0
  return (
    <Collegamento
      verso={`/saldo/${ferie ? 'ferie' : 'permessi'}`}
      da="Assenze"
      className={`fuoco tocco flex flex-col gap-1 rounded-2xl p-4 max-[389px]:p-3 ${pieno ? 'tocco--lime' : 'tocco--bianco shadow-surface'}`}
    >
      <span className="flex items-center justify-between text-sm font-medium max-[389px]:text-xs">
        {saldo < 0 ? `Saldo ${ferie ? 'ferie' : 'permessi'}` : `${ferie ? 'Ferie' : 'Permessi'} restanti`}
        <ChevronRight aria-hidden width={16} height={16} className="-mr-1 shrink-0" />
      </span>
      <span className="py-1">
        <Quantita tipo={tipo} n={saldo} />
      </span>
      <span className="text-xs">{nota}</span>
    </Collegamento>
  )
}
