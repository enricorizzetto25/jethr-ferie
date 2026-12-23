import { CircleInfo, TriangleExclamation } from '@gravity-ui/icons'
import { Alert } from '@heroui/react'
import type { ReactNode } from 'react'
import { Quantita } from '../componenti/Quantita'
import { Schermata, Sezione } from '../componenti/Schermata'
import { al, data, giorni, numero, ore, periodoDi, quanto, quantoConSegno } from '../dominio/formato'
import type { Tipo } from '../dominio/richieste'
import { MATURAZIONE, prossimiMovimenti, residuoDaUsare, righeSaldo, tornaPositivo } from '../dominio/saldi'
import { contestoTelefono, useStato } from '../stato/negozio'

/** S08. Il conto della busta paga in colonna, poi cosa succede da qui in avanti. */
export function DettaglioSaldo({ tipo }: { tipo: Tipo }) {
  const c = contestoTelefono(useStato())
  const r = righeSaldo(c, tipo)
  const residuo = tipo === 'ferie' ? residuoDaUsare(c) : null
  const positivo = r.oggi < 0 ? tornaPositivo(c, tipo) : null
  const breve = (n: number) => (tipo === 'ferie' ? numero(n) : ore(n))
  const conSegno = (n: number) => (n > 0 ? `+${breve(n)}` : breve(n))
  const movimenti = prossimiMovimenti(c, tipo)

  return (
    <Schermata titolo={tipo === 'ferie' ? 'Saldo ferie' : 'Saldo permessi'}>
      <section aria-label="Saldo di oggi" className={`flex flex-col gap-1 rounded-2xl p-4 ${r.oggi > 0 ? 'bg-lime' : 'bg-surface shadow-surface'}`}>
        <Quantita tipo={tipo} n={r.oggi} misura="dati-2xl" />
        <p className="text-sm">
          {r.oggi < 0 ? 'Saldo' : tipo === 'ferie' ? 'Giorni restanti' : 'Ore restanti'} {al(c.oggi)}
          {data(c.oggi, true)}
        </p>
      </section>
      {residuo && (
        <Alert className="mt-3">
          <Alert.Indicator>
            <CircleInfo width={16} height={16} />
          </Alert.Indicator>
          <Alert.Content>
            <Alert.Title>
              {giorni(residuo.giorni)} del {residuo.anno} da usare
            </Alert.Title>
            <Alert.Description>Hai tempo fino al {data(residuo.entro, true)}.</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {r.oggi < 0 && (
        <Alert status="warning" className="mt-3">
          <Alert.Indicator>
            <TriangleExclamation width={16} height={16} />
          </Alert.Indicator>
          <Alert.Content>
            <Alert.Title>Hai usato {quanto(tipo, -r.oggi)} in anticipo</Alert.Title>
            <Alert.Description>
              Li ha approvati l’HR.{positivo && ` Torni in positivo il ${data(positivo)}.`}
            </Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <Sezione titolo="Come si calcola">
        <Righe>
          <Riga nome={`Residuo ${r.anno - 1}`} nota={residuo ? `Entro il ${data(residuo.entro, true)}` : undefined} valore={breve(r.residuo)} />
          <Riga
            nome={tipo === 'ferie' ? `Maturati nel ${r.anno}` : `Maturate nel ${r.anno}`}
            nota={tipo === 'ferie' ? '2,5 giorni al mese' : `${MATURAZIONE.permesso / 60} ore al mese`}
            valore={conSegno(r.maturati)}
          />
          <Riga nome={tipo === 'ferie' ? `Goduti nel ${r.anno}` : `Usate nel ${r.anno}`} valore={r.goduti ? `−${breve(r.goduti)}` : breve(0)} />
          <Riga nome="Saldo di oggi" valore={quanto(tipo, r.oggi)} forte negativo={r.oggi < 0} />
        </Righe>
      </Sezione>

      <Sezione titolo="Come cambierà il saldo">
        <Righe>
          {movimenti.map((m) => (
            <Riga
              key={`${m.data}-${m.richiesta?.id ?? m.tipo}`}
              nome={m.richiesta ? periodoDi(m.richiesta.assenza, true) : data(m.data, true)}
              nota={
                m.richiesta
                  ? `${tipo === 'ferie' ? 'Ferie' : 'Permesso'} ${m.richiesta.stato === 'in-attesa' ? 'in attesa' : tipo === 'ferie' ? 'approvate' : 'approvato'}`
                  : 'Maturazione'
              }
              valore={quantoConSegno(tipo, m.quantita)}
              sotto={`saldo ${breve(m.saldo)}`}
            />
          ))}
        </Righe>
      </Sezione>
    </Schermata>
  )
}

const Righe = ({ children }: { children: ReactNode }) => (
  <dl className="flex flex-col divide-y divide-separator rounded-2xl bg-surface px-4 py-1 shadow-surface">{children}</dl>
)

interface PropsRiga {
  nome: string
  nota?: string
  valore: string
  sotto?: string
  forte?: boolean
  negativo?: boolean
}

function Riga({ nome, nota, valore, sotto, forte, negativo }: PropsRiga) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 py-2.5">
      <dt>
        <span className={`block text-sm ${forte ? 'font-bold' : ''}`}>{nome}</span>
        {nota && <span className="block text-xs text-muted">{nota}</span>}
      </dt>
      <dd className="ml-auto text-right">
        <span className={`block text-sm ${forte ? 'font-bold' : 'font-medium'} ${negativo ? 'text-danger-soft-foreground' : ''}`}>{valore}</span>
        {sotto && <span className="block text-xs text-muted">{sotto}</span>}
      </dd>
    </div>
  )
}
