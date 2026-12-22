import { minutiDi, orario } from '../dominio/formato'
import { senzaRete, useStato } from '../stato/negozio'

/** Barra di sistema, solo nel telefono disegnato. */
export function StatusBar() {
  const s = useStato()
  return (
    <div aria-hidden className="flex h-[50px] shrink-0 items-end justify-between px-8 pb-2 text-[15px] font-semibold">
      <span>{orario(minutiDi(s.adesso))}</span>
      <svg viewBox="0 0 68 14" className="h-3.5 w-[68px]" fill="currentColor">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={i * 5} y={9 - i * 2.6} width="3.4" height={4 + i * 2.6} rx="1" opacity={senzaRete(s) ? 0.25 : 1} />
        ))}
        <path
          opacity={senzaRete(s) ? 0.25 : 1}
          d="M31 3.200c2.400 0 4.600.9 6.200 2.500l1.200-1.300A10.500 10.500 0 0 0 31 1.400c-2.800 0-5.400 1.100-7.400 3l1.200 1.300A8.900 8.900 0 0 1 31 3.200Zm0 4c1.300 0 2.500.5 3.400 1.300l1.200-1.300A6.700 6.700 0 0 0 31 5.400c-1.800 0-3.400.7-4.600 1.800l1.200 1.300A5 5 0 0 1 31 7.200Zm0 3.400-1.900 1.900L31 13.600l1.900-1.100Z"
        />
        <rect x="43.500" y="1.500" width="20" height="11" rx="3.200" fill="none" stroke="currentColor" opacity=".45" />
        <rect x="45" y="3" width="17" height="8" rx="2" />
        <rect x="65" y="5" width="1.500" height="4" rx=".75" opacity=".45" />
      </svg>
    </div>
  )
}
