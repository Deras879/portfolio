import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from 'react'
import Atardecer from './Atardecer.tsx'
import { TEXTOS, type Idioma } from './idioma.ts'
import type { Mundo as Escena } from './mundo/mundo.ts'
import { ENCUADRES } from './mundo/recorrido.ts'
import { narrar, PARADAS, type Accion, type Narracion } from './paradas.ts'

const consulta = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')

function alCambiarMovimiento(avisar: () => void) {
  const c = consulta()
  c?.addEventListener('change', avisar)
  return () => c?.removeEventListener('change', avisar)
}

/** Tras pulsar con el ratón, las teclas vuelven al personaje; con teclado, el foco se queda. */
function devolverFoco(e: MouseEvent<HTMLElement>) {
  if (e.detail > 0) e.currentTarget.blur()
}

interface Props {
  idioma: Idioma
  alFallar: () => void
  children: ReactNode
}

function Mundo({ idioma, alFallar, children }: Props) {
  const quieto = useSyncExternalStore(alCambiarMovimiento, () => consulta()?.matches ?? false)
  const caja = useRef<HTMLDivElement>(null)
  const pie = useRef<HTMLDivElement>(null)
  const escena = useRef<Escena>(null)
  const [lista, setLista] = useState(false)
  // La narración solo dura mientras se está en la parada donde ocurre.
  const [{ parada, narracion }, setMomento] = useState<{ parada: number; narracion?: Narracion }>({ parada: 0 })

  const fallar = useEffectEvent(alFallar)
  const estrenar = useEffectEvent((nueva: Escena) => {
    escena.current = nueva
    // El idioma puede haber cambiado mientras se cargaba.
    nueva.idioma(idioma)
    setLista(true)
  })

  useLayoutEffect(() => {
    const destino = caja.current!
    const tapa = pie.current!
    const lienzo = document.createElement('canvas')
    // Se pide el contexto antes de descargar three: sin WebGL no se descarga nada.
    const gl = lienzo.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })
    if (!gl) {
      fallar()
      return
    }
    destino.append(lienzo)
    let cancelado = false

    import('./mundo/mundo.ts')
      .then(({ montarMundo }) =>
        montarMundo({
          lienzo,
          gl,
          quieto,
          idioma: 'es',
          tapado: () => lienzo.clientHeight - tapa.getBoundingClientRect().top,
          cancelado: () => cancelado,
          alLlegar: (nueva) => setMomento({ parada: nueva }),
          alNarrar: (id, n) =>
            setMomento((m) => (ENCUADRES[m.parada].id === id ? { parada: m.parada, narracion: n } : m)),
          alPerder: () => fallar(),
        }),
      )
      .then((nueva) => {
        if (cancelado) nueva?.desmontar()
        else if (nueva) estrenar(nueva)
      })
      .catch((error: unknown) => {
        if (cancelado) return
        console.warn('La escena 3D no se pudo abrir.', error)
        fallar()
      })

    const vigia = new ResizeObserver(() => escena.current?.tapar())
    vigia.observe(tapa)

    return () => {
      cancelado = true
      vigia.disconnect()
      escena.current?.desmontar()
      escena.current = null
      setLista(false)
      lienzo.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [quieto])

  useEffect(() => {
    escena.current?.idioma(idioma)
  }, [idioma])

  function irA(i: number) {
    const alto = document.documentElement.scrollHeight - innerHeight
    scrollTo({ top: ENCUADRES[i].t * alto, behavior: quieto ? 'instant' : 'smooth' })
  }

  function hacer(e: MouseEvent<HTMLButtonElement>, accion: Accion) {
    escena.current?.hacer(accion)
    devolverFoco(e)
  }

  const textos = TEXTOS[idioma]
  const { id } = ENCUADRES[parada]
  const { nombre, dato, texto, acciones = [], enlace } = PARADAS[id]
  const inicio = id === 'inicio'

  return (
    <div className="mundo">
      {/* La altura que se recorre: el scroll es lo que mueve al personaje. */}
      <div className="recorrido" />
      <div className={lista ? 'escena lista' : 'escena'} ref={caja} role="img" aria-label={textos.escena}>
        <Atardecer />
      </div>
      {children}
      <main>
        <h1 className={lista ? 'titular fuera' : 'titular'}>Deryam Cárdenas</h1>
        <div className="pie" ref={pie}>
          <section className={`tarjeta en-${id}`} aria-labelledby="parada">
            <div>
              <div className="contenido" key={id}>
                <div className="encabezado">
                  <h2 id="parada">{nombre[idioma]}</h2>
                  {dato ? <p className="dato">{dato[idioma]}</p> : null}
                </div>
                {narracion ? null : <p className="relato">{texto[idioma]}</p>}
              </div>
              <p className="relato" role="status">
                {narracion ? narrar(narracion, idioma) : null}
              </p>
              {inicio ? (
                <p className="mover">
                  {lista ? (
                    <>
                      <span className="con-teclas">{textos.mover}</span>
                      <span className="con-dedo">{textos.moverTactil}</span>
                    </>
                  ) : (
                    textos.cargando
                  )}
                </p>
              ) : null}
            </div>
            <div className="acciones">
              {inicio ? (
                <button
                  type="button"
                  className="primero"
                  onClick={(e) => {
                    irA(1)
                    devolverFoco(e)
                  }}
                >
                  {textos.empezar}
                </button>
              ) : null}
              {acciones.map(({ accion, texto: rotulo }, i) => (
                <button
                  key={accion}
                  type="button"
                  className={i ? 'segundo' : 'primero'}
                  disabled={!lista}
                  onClick={(e) => hacer(e, accion)}
                >
                  {rotulo[idioma]}
                </button>
              ))}
              {enlace ? (
                <a
                  className={acciones.length ? 'segundo' : 'primero'}
                  href={enlace.url}
                  {...(enlace.url.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : null)}
                >
                  {enlace.texto[idioma]}
                </a>
              ) : null}
            </div>
          </section>
          <nav className="mapa" aria-label={textos.paradas}>
            {ENCUADRES.map((e, i) => (
              <button
                key={e.id}
                type="button"
                aria-label={`${textos.irA} ${PARADAS[e.id].nombre[idioma]}`}
                aria-current={i === parada ? 'step' : undefined}
                onClick={(ev) => {
                  irA(i)
                  devolverFoco(ev)
                }}
              >
                <span aria-hidden="true">{PARADAS[e.id].nombre[idioma]}</span>
              </button>
            ))}
          </nav>
        </div>
      </main>
    </div>
  )
}

export default Mundo
