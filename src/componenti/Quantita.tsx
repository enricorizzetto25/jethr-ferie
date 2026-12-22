import { numero } from '../dominio/formato'
import type { Tipo } from '../dominio/richieste'

/** Il numero grande del saldo: 16,5 giorni; 20 h 30 min. */
export function Quantita({ tipo, n, misura = 'dati-xl' }: { tipo: Tipo; n: number; misura?: string }) {
  const segno = n < 0 ? '−' : ''
  const h = Math.floor(Math.abs(n) / 60)
  const min = Math.abs(n) % 60
  const pezzi: [string, string][] =
    tipo === 'ferie'
      ? [[numero(n), Math.abs(n) === 1 ? 'giorno' : 'giorni']]
      : [...(h || !min ? [[segno + h, 'h'] as [string, string]] : []), ...(min ? [[(h ? '' : segno) + min, 'min'] as [string, string]] : [])]
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      {pezzi.map(([valore, unita]) => (
        <span key={unita} className="inline-flex items-baseline gap-1">
          <span className={`dati ${misura}`}>{valore}</span> <span className={misura === 'dati-2xl' ? 'text-base font-medium' : 'text-xs font-medium'}>{unita}</span>
        </span>
      ))}
    </span>
  )
}
