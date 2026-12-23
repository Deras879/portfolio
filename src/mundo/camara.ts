import { MathUtils, PerspectiveCamera } from 'three'
import type { Viaje } from '../logica/peticiones.ts'
import { S2 } from './plano.ts'
import { ENCUADRES, type Punto } from './recorrido.ts'
import { amortiguar } from './taller.ts'

const CAMPO = 30
/** Mitad de lo que se ve de alto a una unidad de distancia. */
const TAN = Math.tan(MathUtils.degToRad(CAMPO / 2))
const PLANO_GENERAL = { x: 22.6, y: S2 + 4, ancho: 38 }

/** Un encuadre que manda sobre el camino: la ventana del 602 o una de sus habitaciones. */
export interface Plano {
  x: number
  y: number
  ancho: number
  alto: number
}

export interface Escena {
  dt: number
  t: number
  pos: Punto
  parada: number
  guia: { viaje: Viaje; x: number } | null
  plano?: Plano | null
}

/**
 * La cámara acompaña al personaje y, en cada parada, encuadra lo que hay que ver
 * dentro de la parte de la ventana que la tarjeta deja libre.
 */
export function crearCamara(quieto: boolean) {
  const camara = new PerspectiveCamera(CAMPO, 1, 1, 260)
  const medidas = { ancho: 1, alto: 1, tapado: 0, cabecera: 0 }
  let tapado = -1
  let vista: { x: number; y: number; d: number } | null = null

  const objetivo = ({ t, pos, parada, guia, plano }: Escena) => {
    const { ancho, alto } = medidas
    const libre = Math.max(0.45, 1 - (medidas.tapado + medidas.cabecera) / alto)
    const aspecto = ancho / alto
    const paraAncho = (w: number) => w / (2 * TAN * aspecto)
    const paraAlto = (h: number) => h / (2 * TAN * libre)

    if (plano) return { x: plano.x, y: plano.y, d: Math.max(paraAncho(plano.ancho), paraAlto(plano.alto)) }

    const abajo = pos.y < -2
    let x = pos.x
    let y = pos.y + (abajo ? 2.8 : 3)
    let d = Math.max(abajo ? 20 : 22, paraAlto(abajo ? 8.4 : 9))

    const e = ENCUADRES[parada]
    const peso = MathUtils.smoothstep(1 - Math.abs(e.t - t) / e.alcance, 0, 1)
    x = MathUtils.lerp(x, e.x, peso)
    y = MathUtils.lerp(y, e.y, peso)
    d = MathUtils.lerp(d, Math.max(paraAncho(e.ancho), paraAlto(e.alto), abajo ? 19 : 21), peso)

    if (guia && e.id === 'gastos') {
      const cabenTodos = aspecto > 1.2
      if (guia.viaje.primero || !cabenTodos) {
        x = Math.max(8, guia.x)
        y = S2 + 2.4
      } else {
        // Con varios en camino, mejor verlos todos.
        x = PLANO_GENERAL.x
        y = PLANO_GENERAL.y
        d = Math.max(d, paraAncho(PLANO_GENERAL.ancho))
      }
    }
    return { x, y, d }
  }

  return {
    camara,
    /** `tapado` y `cabecera`: los píxeles que la interfaz ocupa por abajo y por arriba. */
    medir(nuevas: typeof medidas) {
      // Una pestaña de fondo puede medir 0: dividir por eso dejaría la vista en NaN para siempre.
      if (nuevas.ancho <= 0 || nuevas.alto <= 0) return
      Object.assign(medidas, nuevas)
      if (tapado < 0) tapado = medidas.tapado
      camara.aspect = medidas.ancho / medidas.alto
    },
    /** El fotograma siguiente aparece ya en su sitio, sin recorrido. */
    cortar() {
      vista = null
    },
    actualizar(escena: Escena) {
      const meta = objetivo(escena)
      const { dt } = escena
      if (quieto || !vista) {
        vista = meta
        tapado = medidas.tapado
      } else {
        vista.x = amortiguar(vista.x, meta.x, 4.2, dt)
        vista.y = amortiguar(vista.y, meta.y, 4.2, dt)
        vista.d = amortiguar(vista.d, meta.d, 2.6, dt)
        tapado = amortiguar(tapado, medidas.tapado, 5, dt)
      }
      // Desplaza la imagen para que el centro caiga en el hueco libre, sin deformar la perspectiva.
      const { ancho, alto } = medidas
      camara.setViewOffset(ancho, alto, 0, (tapado - medidas.cabecera) / 2, ancho, alto)
      camara.position.set(vista.x, vista.y + vista.d * 0.13, vista.d)
      camara.lookAt(vista.x, vista.y, -1.5)
      return vista
    },
  }
}
