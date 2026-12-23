import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'
import Atardecer from './Atardecer.tsx'
import { TEXTOS, type Idioma } from './idioma.ts'
import { SALAS, type Visita } from './logica/torre.ts'
import type { Mundo as Escena } from './mundo/mundo.ts'
import { ENCUADRES } from './mundo/recorrido.ts'
import { fichaDeSala, HABITACIONES, narrar, PARADAS, type Accion, type Narracion, type Parada } from './paradas.ts'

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
  const tarjeta = useRef<HTMLElement>(null)
  const escena = useRef<Escena>(null)
  const [lista, setLista] = useState(false)
  // La narración solo dura mientras se está en la parada donde ocurre.
  const [{ parada, narracion }, setMomento] = useState<{ parada: number; narracion?: Narracion }>({ parada: 0 })
  const [visita, setVisita] = useState<Visita | null>(null)
  const enVisita = visita !== null && visita.fase !== 'fuera'
  const sala = visita?.fase === 'dentro' || visita?.fase === 'sale' ? visita : null
  const dentro = sala !== null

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
          alVisitar: setVisita,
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
      setVisita(null)
      lienzo.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [quieto])

  useEffect(() => {
    escena.current?.idioma(idioma)
  }, [idioma])

  // Dentro del 602 la rueda y el dedo cambian de habitación: la página espera quieta.
  useLayoutEffect(() => {
    if (!enVisita) return
    const { classList } = document.documentElement
    classList.add('de-visita')
    return () => classList.remove('de-visita')
  }, [enVisita])

  // Al entrar y al salir cambian todos los botones: el foco se queda en la tarjeta en vez de perderse.
  const estabaDentro = useRef(false)
  useLayoutEffect(() => {
    if (dentro !== estabaDentro.current && lista) tarjeta.current?.focus({ preventScroll: true })
    estabaDentro.current = dentro
  }, [dentro, lista])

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
  const ficha: Parada = sala ? fichaDeSala(sala) : PARADAS[id]
  const { nombre, dato, texto, acciones = [], enlaces = [] } = ficha
  const cambiaElSitio = visita?.fase === 'cubre' || visita?.fase === 'sale'
  const inicio = id === 'inicio'

  const mapa = sala
    ? SALAS.map((s, i) => ({ id: s, ...HABITACIONES[s], actual: i === sala.sala, alPulsar: () => escena.current?.irASala(i) }))
    : ENCUADRES.map((e, i) => {
        const { nombre: lugar } = PARADAS[e.id]
        const ir = { es: `${TEXTOS.es.irA} ${lugar.es}`, en: `${TEXTOS.en.irA} ${lugar.en}` }
        return { id: e.id, nombre: lugar, ir, actual: i === parada, alPulsar: () => irA(i) }
      })

  return (
    <div className="mundo">
      {/* La altura que se recorre: el scroll es lo que mueve al personaje. */}
      <div className="recorrido" />
      <div className={lista ? 'escena lista' : 'escena'} ref={caja} role="img" aria-label={dentro ? textos.escenaLoft : textos.escena}>
        <Atardecer />
      </div>
      <div className={cambiaElSitio ? 'velo echado' : 'velo'} />
      {children}
      <main>
        <h1 className={lista ? 'titular fuera' : 'titular'}>Deryam Cárdenas</h1>
        <div className="pie" ref={pie}>
          <section className={inicio ? 'tarjeta saludo' : 'tarjeta'} aria-labelledby="parada" ref={tarjeta} tabIndex={-1}>
            <div>
              <div className="contenido" key={sala ? SALAS[sala.sala] : id}>
                <div className="encabezado">
                  <h2 id="parada">{nombre[idioma]}</h2>
                  {dato ? <p className="dato">{dato[idioma]}</p> : null}
                </div>
                {narracion || sala ? null : <p className="relato">{texto[idioma]}</p>}
              </div>
              <p className="relato" role="status">
                {sala ? (
                  <>
                    <span className="oculto">{nombre[idioma]}. </span>
                    {texto[idioma]}
                  </>
                ) : narracion ? (
                  narrar(narracion, idioma)
                ) : null}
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
                  // Por posición: al cambiar de habitación el botón es el mismo y no pierde el foco.
                  key={i}
                  type="button"
                  className={i ? 'segundo' : 'primero'}
                  disabled={!lista}
                  onClick={(e) => hacer(e, accion)}
                >
                  {rotulo[idioma]}
                </button>
              ))}
              {enlaces.map((enlace) => (
                <a
                  key={enlace.url}
                  className={acciones.length || enlace !== enlaces[0] ? 'segundo' : 'primero'}
                  href={enlace.url}
                  {...(enlace.url.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : null)}
                >
                  {enlace.texto[idioma]}
                </a>
              ))}
            </div>
          </section>
          <nav
            className="mapa"
            aria-label={sala ? textos.habitaciones : textos.paradas}
            style={{ '--n': mapa.length } as CSSProperties}
          >
            {mapa.map(({ id: destino, nombre: rotulo, ir, actual, alPulsar }) => (
              <button
                key={destino}
                type="button"
                aria-label={ir[idioma]}
                aria-current={actual ? 'step' : undefined}
                onClick={(e) => {
                  alPulsar()
                  devolverFoco(e)
                }}
              >
                <span aria-hidden="true">{rotulo[idioma]}</span>
              </button>
            ))}
          </nav>
        </div>
      </main>
    </div>
  )
}

export default Mundo
