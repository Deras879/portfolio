import {
  Curve,
  DirectionalLight,
  HemisphereLight,
  Object3D,
  PCFShadowMap,
  Raycaster,
  Scene,
  Timer,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import type { Idioma } from '../idioma.ts'
import { crearLlamada } from '../logica/llamada.ts'
import { crearPeticiones } from '../logica/peticiones.ts'
import { ordenDe, ordenDeTecla, type Orden } from '../logica/teclado.ts'
import type { Accion, Narracion } from '../paradas.ts'
import { crearCamara } from './camara.ts'
import { LETRA } from './letreros.ts'
import { liberar, Luces, type Cuadro, type Obra, type Zona } from './obra.ts'
import { C } from './paleta.ts'
import { crearPaquetes } from './paquetes.ts'
import { crearPersonaje } from './personaje.ts'
import { ZP } from './plano.ts'
import { ENCUADRES, LARGO, paradaEn, punto, type ParadaId } from './recorrido.ts'
import { crearSueltas } from './sueltas.ts'
import { amortiguar, crearMateriales, Taller } from './taller.ts'
import { crearBackend } from './zonas/backend.ts'
import { crearCalle } from './zonas/calle.ts'
import { crearDatos } from './zonas/datos.ts'
import { crearFrontend } from './zonas/frontend.ts'
import { crearNeurolead } from './zonas/neurolead.ts'
import { crearNube } from './zonas/nube.ts'
import { crearTierra } from './zonas/tierra.ts'

/** Unidades por segundo al caminar con el teclado. */
const VELOCIDAD = 8.5
const TRAMOS_CABLE = 800
const LADOS_CABLE = 7

export interface Avisos {
  alLlegar(parada: number): void
  alNarrar(parada: ParadaId, narracion: Narracion): void
  alPerder(): void
}

interface Opciones extends Avisos {
  lienzo: HTMLCanvasElement
  gl: WebGL2RenderingContext
  idioma: Idioma
  quieto: boolean
  /** Alto en píxeles de lo que la interfaz tapa por abajo. */
  tapado: () => number
  cancelado: () => boolean
}

export interface Mundo {
  hacer(accion: Accion): void
  idioma(idioma: Idioma): void
  /** La interfaz tapa más o menos escena que antes. */
  tapar(): void
  desmontar(): void
}

/** Deja respirar al navegador entre una pieza y la siguiente. */
const respirar = () => new Promise((listo) => setTimeout(listo))

const alturaScroll = () => document.documentElement.scrollHeight - innerHeight

export async function montarMundo(o: Opciones): Promise<Mundo | null> {
  const { lienzo, gl, quieto } = o
  // La letra se dibuja en texturas: hay que tenerla antes de empezar.
  await document.fonts.load(`900 80px ${LETRA}`, 'ÁR¿')
  if (o.cancelado()) return null

  const render = new WebGLRenderer({ canvas: lienzo, context: gl, antialias: true })
  render.shadowMap.enabled = true
  render.shadowMap.type = PCFShadowMap
  const escena = new Scene()
  const materiales = crearMateriales()
  const peticiones = crearPeticiones({ pausado: quieto })
  const llamada = crearLlamada()
  const luces = new Luces()
  const sueltas = crearSueltas(escena, materiales)
  const obra: Obra = { escena, materiales, luces, peticiones, llamada, quieto, pulsables: [] }

  const soltarTodo = () => {
    render.setAnimationLoop(null)
    liberar(escena)
    Object.values(materiales).forEach((m) => m.dispose())
    sol.dispose()
    render.dispose()
  }

  escena.add(new HemisphereLight('#ffe2cf', '#8b3fb0', 1.75))
  const sol = new DirectionalLight('#fff0d8', 2.3)
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 2048)
  Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 20, bottom: -20, near: 1, far: 90 })
  sol.shadow.bias = -0.0006
  sol.shadow.normalBias = 0.04
  escena.add(sol, sol.target)

  const paquetes = crearPaquetes(obra)
  const zonas: Zona[] = [paquetes.zona]
  let datos!: ReturnType<typeof crearDatos>
  const construir: (() => Zona | void)[] = [
    () => crearTierra(obra),
    () => crearCalle(obra),
    () => crearFrontend(obra),
    () => crearBackend(obra),
    () => crearNeurolead(obra),
    () => (datos = crearDatos(obra)).zona,
    () => crearNube(obra),
  ]
  for (const zona of construir) {
    await respirar()
    if (o.cancelado()) {
      soltarTodo()
      return null
    }
    const z = zona()
    if (z) zonas.push(z)
  }
  const personaje = crearPersonaje(escena, materiales, quieto)
  const cable = crearCable()
  escena.add(cable)
  const { camara, ...camarografo } = crearCamara(quieto)

  /* ---------- medidas e idioma ---------- */
  const tapar = () => {
    const { clientWidth: ancho, clientHeight: alto } = lienzo
    // En vertical, la barra de arriba cruza toda la ventana.
    camarografo.medir({ ancho, alto, tapado: o.tapado(), cabecera: ancho < alto ? 60 : 0 })
  }
  const medir = () => {
    render.setPixelRatio(Math.min(devicePixelRatio, 2))
    render.setSize(lienzo.clientWidth, lienzo.clientHeight, false)
    tapar()
  }
  const cambiarIdioma = (idioma: Idioma) => zonas.forEach((z) => z.idioma?.(idioma))
  medir()
  cambiarIdioma(o.idioma)

  /* ---------- acciones ---------- */
  const pos = new Vector3(0, 0, ZP)
  const hacer = (accion: Accion) => {
    if (accion === 'registrar') peticiones.enviar(true)
    if (accion === 'colarse') peticiones.enviar(false)
    if (accion === 'llamar' && llamada.llamar() === 'completa') o.alNarrar('neurolead', { clave: 'completa' })
    if (accion === 'borrar') {
      o.alNarrar('datos', { clave: 'denegado' })
      datos.denegar()
      if (!quieto) sueltas.sacudir(pos)
    }
  }

  const saltar = () => personaje.saltar()
  const teclas = new Set<Orden>()
  const alPulsarTecla = (e: KeyboardEvent) => {
    const orden = ordenDe(e)
    if (!orden) return
    e.preventDefault()
    if (orden === 'salta') saltar()
    else teclas.add(orden)
  }
  const alSoltarTecla = (e: KeyboardEvent) => {
    const orden = ordenDeTecla(e.key)
    if (orden) teclas.delete(orden)
  }
  const soltarTeclas = () => teclas.clear()

  const rayo = new Raycaster()
  const raton = new Vector2()
  const corte = new Vector3()
  const apuntar = (e: MouseEvent): (() => void) | undefined => {
    raton.set((e.clientX / lienzo.clientWidth) * 2 - 1, 1 - (e.clientY / lienzo.clientHeight) * 2)
    rayo.setFromCamera(raton, camara)
    const id = ENCUADRES[parada].id
    const objeto = obra.pulsables.find((p) => p.parada === id && rayo.ray.intersectBox(p.caja, corte))
    if (objeto) return () => hacer(objeto.accion)
    // Tocar al técnico lo hace saltar: en el móvil no hay barra espaciadora.
    corte.set(pos.x, pos.y + 1.2, pos.z)
    return rayo.ray.distanceToPoint(corte) < 1.1 ? saltar : undefined
  }
  const alPulsar = (e: MouseEvent) => apuntar(e)?.()
  const alMover = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') lienzo.style.cursor = apuntar(e) ? 'pointer' : ''
  }

  /* ---------- bucle ---------- */
  let t = paradaInicial()
  let parada = -1
  const reloj = new Timer()

  function paradaInicial() {
    return Math.min(1, Math.max(0, scrollY / Math.max(1, alturaScroll())))
  }

  function cuadro(ms: number) {
    reloj.update(ms)
    // En una pestaña de fondo la ventana puede medir 0: no hay nada que dibujar todavía.
    if (!lienzo.clientWidth || !lienzo.clientHeight || alturaScroll() <= 0) return
    const dt = Math.min(0.05, Math.max(0, reloj.getDelta()))
    const seg = reloj.getElapsed()
    if (teclas.size === 1) {
      const sentido = teclas.has('avanza') ? 1 : -1
      scrollBy({ top: (sentido * dt * alturaScroll() * VELOCIDAD) / LARGO, behavior: 'instant' })
    }
    const meta = paradaInicial()
    const antes = t
    const nueva = paradaEn(quieto ? meta : t)
    // Con «reducir movimiento» no hay paseo: se pasa de una parada a la siguiente de un corte.
    t = quieto ? ENCUADRES[nueva].t : amortiguar(t, meta, 9, dt)
    punto(t, pos)
    if (nueva !== parada) {
      parada = nueva
      o.alLlegar(parada)
    }

    for (const aviso of peticiones.avanzar(dt)) {
      paquetes.avisar(aviso)
      if (aviso.narrar) o.alNarrar('gastos', contar(aviso.suceso, aviso.viaje.categoria))
    }
    for (const fase of llamada.avanzar(dt)) o.alNarrar('neurolead', { clave: fase })

    if (personaje.actualizar({ t, dt, delta: t - antes, seg, pos })) sueltas.sacudir(pos)
    cable.geometry.setDrawRange(0, Math.floor(t * TRAMOS_CABLE) * LADOS_CABLE * 6)
    luces.actualizar(t, quieto ? 1 : dt)
    sueltas.actualizar(dt)
    const c: Cuadro = { dt, seg, t, pos }
    for (const z of zonas) z.actualizar?.(c)

    const vista = camarografo.actualizar({ dt, t, pos, parada, guia: paquetes.guia() })
    sol.position.set(vista.x - 14, vista.y + 17, 34)
    sol.target.position.set(vista.x, vista.y, -2)
    render.render(escena, camara)
  }

  function contar(suceso: Parameters<typeof paquetes.avisar>[0]['suceso'], categoria: number | null): Narracion {
    if (suceso === 'sale') return { clave: suceso, categoria: categoria ?? 0 }
    if (suceso === 'listo') return { clave: suceso, gastos: peticiones.guardados }
    return { clave: suceso }
  }

  /* ---------- arranque ---------- */
  await calentar()
  if (o.cancelado()) {
    soltarTodo()
    return null
  }

  /** Compila y sube todo a la tarjeta antes de enseñar nada: así el primer paquete no da un tirón. */
  async function calentar() {
    await render.compileAsync(escena, camara)
    if (o.cancelado()) return
    const estado: { objeto: Object3D; visible: boolean; recorte: boolean }[] = []
    escena.traverse((objeto) => {
      estado.push({ objeto, visible: objeto.visible, recorte: objeto.frustumCulled })
      objeto.visible = true
      objeto.frustumCulled = false
    })
    render.render(escena, camara)
    for (const { objeto, visible, recorte } of estado) {
      objeto.visible = visible
      objeto.frustumCulled = recorte
    }
  }

  const alPerder = (e: Event) => {
    e.preventDefault()
    o.alPerder()
  }
  const alOcultar = () => {
    soltarTeclas()
    render.setAnimationLoop(document.hidden ? null : cuadro)
  }
  const eventos = new AbortController()
  const { signal } = eventos
  addEventListener('keydown', alPulsarTecla, { signal })
  addEventListener('keyup', alSoltarTecla, { signal })
  addEventListener('blur', soltarTeclas, { signal })
  addEventListener('resize', medir, { signal })
  document.addEventListener('visibilitychange', alOcultar, { signal })
  lienzo.addEventListener('click', alPulsar, { signal })
  lienzo.addEventListener('pointermove', alMover, { signal, passive: true })
  lienzo.addEventListener('webglcontextlost', alPerder, { signal })
  cuadro(performance.now())
  alOcultar()

  return {
    hacer,
    idioma: cambiarIdioma,
    tapar,
    desmontar() {
      eventos.abort()
      soltarTodo()
    },
  }

  /** El cable amarillo, entero desde el principio; se enseña hasta donde llega el personaje. */
  function crearCable() {
    class Tendido extends Curve<Vector3> {
      getPoint(u: number, destino = new Vector3()) {
        punto(u, destino)
        destino.y += 0.08
        destino.z = ZP + 0.55
        return destino
      }
    }
    const geo = new TubeGeometry(new Tendido(), TRAMOS_CABLE, 0.075, LADOS_CABLE)
    const malla = new Taller().pieza(geo, C.amarillo).malla(materiales.mate, escena)
    malla.frustumCulled = false
    return malla
  }
}
