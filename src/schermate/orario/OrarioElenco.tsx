import { useEffect, useRef } from 'react'
import { Header, ListBox, ListBoxItem, ListBoxSection } from 'react-aria-components'
import { Foglio } from '../../componenti/Foglio'
import { dataConGiorno, maiuscola, orario, ore } from '../../dominio/formato'
import { fini, GIORNATA, inizi, minutiLavorativi, ORARIO, type Minuti } from '../../dominio/orario'
import { useAllApertura, type PropsOrario } from './comune'

/** Gli orari che le persone chiamano per nome. */
const nomeInizio = (t: Minuti) => (t === GIORNATA.da ? 'inizio giornata' : t === ORARIO.pomeriggio.da ? 'dopo la pausa' : '')
const nomeFine = (t: Minuti) => (t === ORARIO.mattina.a ? 'inizio pausa' : t === GIORNATA.a ? 'fine giornata' : '')

/**
 * Prova C. Un elenco: si legge, si tocca, si va avanti. Per la fine ogni riga dice quante ore usa,
 * così si sceglie anche partendo dalla durata («mi servono 2 ore»). Nessun gesto e nessuna conferma.
 */
export function OrarioElenco({ aperto, cambia, giorno, da, a, occupate, parte, scegli }: PropsOrario) {
  const [s, imposta] = useAllApertura(aperto, () => ({ passo: parte, da }))
  const titolo = useRef<HTMLHeadingElement>(null)
  const elenco = useRef<HTMLDivElement>(null)
  const primo = s.passo === 'da'
  const scelto = primo ? s.da : a

  useEffect(() => {
    if (!aperto) return
    titolo.current?.focus({ preventScroll: true })
    const riga = elenco.current?.querySelector('[data-selected]') ?? elenco.current?.querySelector('[role=option]')
    riga?.scrollIntoView({ block: 'center' })
  }, [aperto, s.passo])

  const tocca = (t: Minuti) => {
    if (!primo) scegli({ da: s.da, a: t })
    else if (a !== undefined && fini(t, occupate).includes(a)) scegli({ da: t, a })
    else {
      scegli({ da: t, a: undefined })
      return imposta({ passo: 'a', da: t })
    }
    cambia(false)
  }

  const validi = primo ? inizi(occupate) : s.da !== undefined ? fini(s.da, occupate) : []
  const gruppi = (['mattina', 'pomeriggio'] as const)
    .map((nome) => {
      const f = ORARIO[nome]
      return { nome, orari: validi.filter((t) => (primo ? t >= f.da && t < f.a : t > f.da && t <= f.a)) }
    })
    .filter((g) => g.orari.length)

  return (
    <Foglio
      aperto={aperto}
      cambia={cambia}
      rifTitolo={titolo}
      titolo={primo ? 'Da che ora?' : 'Fino a che ora?'}
      descrizione={`${maiuscola(dataConGiorno(giorno))}, ${primo ? 'orario 9:00-18:00' : `dalle ${orario(s.da ?? 0)}`}`}
    >
      <ListBox
        ref={elenco}
        key={s.passo}
        aria-label={primo ? 'Orario di inizio' : 'Orario di fine'}
        selectionMode="single"
        selectedKeys={scelto === undefined ? [] : [String(scelto)]}
        // Toccare l’orario già scelto lo conferma: l’elenco lo segnalerebbe come selezione vuota.
        onSelectionChange={(k) => tocca(k !== 'all' && k.size ? Number([...k][0]) : scelto!)}
        className="elenco-orari"
      >
        {gruppi.map(({ nome, orari }) => (
          <ListBoxSection key={nome} id={nome}>
            <Header className="elenco-orari__gruppo">{maiuscola(nome)}</Header>
            {orari.map((t) => {
              const durata = primo ? '' : ore(minutiLavorativi({ da: s.da!, a: t }))
              const noto = primo ? nomeInizio(t) : nomeFine(t)
              return (
                <ListBoxItem key={t} id={String(t)} textValue={[orario(t), noto, durata].filter(Boolean).join(', ')} className="elenco-orari__riga" data-intera={t % 60 === 0}>
                  <span className="elenco-orari__ora">{orario(t)}</span>
                  <span className="text-xs text-muted">{noto}</span>
                  {durata && <span className="ml-auto text-sm font-medium">{durata}</span>}
                </ListBoxItem>
              )
            })}
          </ListBoxSection>
        ))}
      </ListBox>
    </Foglio>
  )
}
