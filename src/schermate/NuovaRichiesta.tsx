import { ChevronRight } from '@gravity-ui/icons'
import { Button } from 'react-aria-components'
import { Foglio } from '../componenti/Foglio'
import { quanto } from '../dominio/formato'
import type { Tipo } from '../dominio/richieste'
import { saldoOggi } from '../dominio/saldi'
import { apriModulo, contestoTelefono, moduloVuoto, useStato } from '../stato/negozio'
import { vai } from '../stato/percorso'
import { notaSaldo } from '../dominio/esito'

/** S02. Due opzioni con il saldo accanto: si sceglie il tipo sapendo già cosa conviene usare. */
export function NuovaRichiesta({ aperto, cambia }: { aperto: boolean; cambia: (a: boolean) => void }) {
  const s = useStato()
  const c = contestoTelefono(s)
  const scegli = (tipo: Tipo) => {
    apriModulo(moduloVuoto(tipo))
    vai(`/richiesta/${tipo}`)
  }
  return (
    <Foglio aperto={aperto} cambia={cambia} titolo="Nuova richiesta">
      <div className="flex flex-col rounded-2xl py-1 shadow-surface">
        {(['ferie', 'permesso'] as const).map((tipo) => {
          const spento = tipo === 'permesso' && !s.permessiAttivi
          return (
            <Button
              key={tipo}
              onPress={() => scegli(tipo)}
              isDisabled={spento}
              className="fuoco flex min-h-15 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2 text-left hover:bg-default/60 disabled:cursor-default disabled:text-[#8a908c]"
            >
              <span className="flex flex-1 flex-wrap items-center justify-between gap-x-3">
                <span>
                  <span className="block text-sm font-medium">{tipo === 'ferie' ? 'Ferie' : 'Permesso'}</span>
                  <span className={`block text-xs ${spento ? '' : 'text-muted'}`}>{tipo === 'ferie' ? 'Uno o più giorni' : 'Una o più ore'}</span>
                </span>
                {!spento && (
                  <span className="text-right">
                    <span className="block text-sm font-semibold">{quanto(tipo, saldoOggi(c, tipo))}</span>
                    <span className="block text-xs text-muted">{notaSaldo(c, tipo)}</span>
                  </span>
                )}
              </span>
              {!spento && <ChevronRight aria-hidden width={16} height={16} className="shrink-0" />}
            </Button>
          )
        })}
      </div>
      {!s.permessiAttivi && (
        <p className="pt-3 text-sm text-muted">I permessi a ore non sono attivi per la tua azienda. Per informazioni scrivi all’HR.</p>
      )}
    </Foglio>
  )
}
