import { Check } from '@gravity-ui/icons'
import { ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { useId, useState } from 'react'
import type { Giorno } from '../dominio/calendario'
import { dataConGiorno, dataCorta, maiuscola } from '../dominio/formato'
import type { Parte } from '../dominio/richieste'
import { cambiaModulo, contestoTelefono, richiesteTelefono, useStato, type ModuloFerie } from '../stato/negozio'
import { CalendarioPeriodo } from './Calendario'
import { SchermataModulo } from './Modulo'

/** Una mezza giornata resta finché il suo giorno resta (EC 04). */
function cambiaDate(m: ModuloFerie, inizio: Giorno, fine: Giorno) {
  const uno = inizio === fine
  const primo: Parte = m.inizio === inizio && (uno || m.primo !== 'mattina') ? m.primo : 'intera'
  cambiaModulo({ inizio, fine, primo, ultimo: !uno && m.fine === fine ? m.ultimo : 'intera' })
}

/** S03. Calendario, mezze giornate, nota. Il conto è sempre in vista sopra il pulsante. */
export function RichiestaFerie() {
  const s = useStato()
  const [aMeta, segna] = useState(false)
  const c = contestoTelefono(s)
  return (
    <SchermataModulo tipo="ferie" aMeta={aMeta}>
      {(m, esito) => (
        <div className="rounded-2xl bg-surface p-4 shadow-surface">
          <CalendarioPeriodo
            // Una richiesta diversa riparte dal suo mese.
            key={m.modifica ?? m.bozza ?? 'nuova'}
            oggi={c.oggi}
            richieste={richiesteTelefono(s)}
            esclusa={m.modifica}
            inizio={m.inizio}
            fine={m.fine}
            inConflitto={esito.giorniInConflitto}
            cambia={(inizio, fine) => cambiaDate(m, inizio, fine)}
            aMeta={segna}
          />
          {m.inizio && m.fine && (
            <div className="flex flex-col gap-2 pt-3">
              {m.inizio === m.fine ? (
                <MezzaGiornata
                  titolo={maiuscola(dataConGiorno(m.inizio))}
                  parti={['intera', 'mattina', 'pomeriggio']}
                  valore={m.primo}
                  cambia={(primo) => cambiaModulo({ primo })}
                />
              ) : (
                <>
                  <MezzaGiornata
                    titolo="Primo giorno"
                    giorno={dataCorta(m.inizio)}
                    parti={['intera', 'pomeriggio']}
                    valore={m.primo}
                    cambia={(primo) => cambiaModulo({ primo })}
                  />
                  <MezzaGiornata
                    titolo="Ultimo giorno"
                    giorno={dataCorta(m.fine)}
                    parti={['intera', 'mattina']}
                    valore={m.ultimo}
                    cambia={(ultimo) => cambiaModulo({ ultimo })}
                  />
                </>
              )}
            </div>
          )}
        </div>
      )}
    </SchermataModulo>
  )
}

interface PropsMezza {
  titolo: string
  giorno?: string
  parti: Parte[]
  valore: Parte
  cambia: (p: Parte) => void
}

function MezzaGiornata({ titolo, giorno, parti, valore, cambia }: PropsMezza) {
  const id = useId()
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <p id={id} className="text-sm font-medium">
        {titolo}
        {giorno && <span className="block text-xs font-normal text-muted">{giorno}</span>}
      </p>
      <ToggleButtonGroup
        aria-labelledby={id}
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[valore]}
        onSelectionChange={(k) => cambia([...k][0] as Parte)}
        fullWidth={parti.length > 2}
        className={parti.length > 2 ? '' : 'ml-auto'}
      >
        {parti.map((p) => (
          <ToggleButton key={p} id={p}>
            {({ isSelected }) => (
              <>
                {isSelected && <Check aria-hidden />}
                {maiuscola(p)}
              </>
            )}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  )
}
