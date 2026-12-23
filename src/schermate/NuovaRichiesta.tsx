import { ChevronRight } from '@gravity-ui/icons'
import { Button } from 'react-aria-components'
import { Foglio } from '../componenti/Foglio'
import { quantoResta } from '../dominio/formato'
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
      <div className="lista">
        {(['ferie', 'permesso'] as const).map((tipo) => {
          const spento = tipo === 'permesso' && !s.permessiAttivi
          return (
            <Button
              key={tipo}
              onPress={() => scegli(tipo)}
              isDisabled={spento}
              className="fuoco tocco flex min-h-15 items-center gap-3 px-3 py-2 text-left disabled:cursor-default disabled:text-[#8a908c]"
            >
              <span className="flex flex-1 flex-wrap items-center justify-between gap-x-3">
                <span>
                  <span className="block text-sm font-medium">{tipo === 'ferie' ? 'Ferie' : 'Permesso'}</span>
                  <span className={`block text-xs ${spento ? '' : 'text-muted'}`}>{tipo === 'ferie' ? 'Uno o più giorni' : 'Una o più ore'}</span>
                </span>
                {!spento && (
                  <span className="text-right">
                    <span className="block text-sm font-semibold">{quantoResta(tipo, saldoOggi(c, tipo))}</span>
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
