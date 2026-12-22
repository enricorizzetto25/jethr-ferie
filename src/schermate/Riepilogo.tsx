import { CircleExclamation, CircleInfo, TriangleExclamation } from '@gravity-ui/icons'
import { Alert } from '@heroui/react'
import type { Esito } from '../dominio/esito'

export function Riepilogo({ esito: { tono, titolo, testo } }: { esito: Esito }) {
  return (
    <div role="status" aria-atomic="true" id="riepilogo">
      {tono === 'vuoto' || tono === 'conto' ? (
        <div className="flex min-h-[74px] flex-col gap-1.5 rounded-2xl bg-surface px-4 py-3.5 shadow-surface">
          <p className={tono === 'conto' ? 'dati dati-sm' : 'text-sm leading-6 font-medium'}>{titolo}</p>
          <p className="text-xs text-muted">{testo}</p>
        </div>
      ) : (
        <Alert status={tono === 'info' ? 'default' : tono}>
          <Alert.Indicator>
            {tono === 'info' ? <CircleInfo width={16} height={16} /> : tono === 'warning' ? <TriangleExclamation width={16} height={16} /> : <CircleExclamation width={16} height={16} />}
          </Alert.Indicator>
          <Alert.Content>
            <Alert.Title>{titolo}</Alert.Title>
            <Alert.Description>{testo}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
    </div>
  )
}
