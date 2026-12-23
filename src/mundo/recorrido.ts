import { BX, CIMA, LX, S1, S2 } from './plano.ts'

export interface Punto {
  x: number
  y: number
}

const VERTICES = [
  [-16.2, 0],
  [BX, 0],
  [BX, S1],
  [1.1, S1],
  [1.1, S2],
  [LX, S2],
  [LX, CIMA + 0.05],
  [LX - 7.9, CIMA + 0.05],
] as const
const RADIO_ESQUINA = 0.55
const MUESTRAS = 900

/** El camino con las esquinas redondeadas, en puntos separados por igual. */
function trazar(): { muestras: Punto[]; largo: number } {
  const puntos: Punto[] = [{ x: VERTICES[0][0], y: VERTICES[0][1] }]
  for (let i = 1; i < VERTICES.length; i++) {
    const [x, y] = VERTICES[i]
    const sig = VERTICES[i + 1]
    if (!sig) {
      puntos.push({ x, y })
      break
    }
    const hacia = ([ox, oy]: readonly [number, number]): Punto => {
      const d = Math.hypot(ox - x, oy - y)
      return { x: x + ((ox - x) / d) * RADIO_ESQUINA, y: y + ((oy - y) / d) * RADIO_ESQUINA }
    }
    const a = hacia(VERTICES[i - 1])
    const b = hacia(sig)
    for (let k = 0; k <= 8; k++) {
      const u = k / 8
      const [p, q, r] = [(1 - u) ** 2, 2 * u * (1 - u), u * u]
      puntos.push({ x: p * a.x + q * x + r * b.x, y: p * a.y + q * y + r * b.y })
    }
  }
  const hasta = [0]
  for (let i = 1; i < puntos.length; i++) {
    hasta.push(hasta[i - 1] + Math.hypot(puntos[i].x - puntos[i - 1].x, puntos[i].y - puntos[i - 1].y))
  }
  const largo = hasta[hasta.length - 1]
  let k = 1
  const muestras = Array.from({ length: MUESTRAS + 1 }, (_, i) => {
    const s = (i / MUESTRAS) * largo
    while (k < puntos.length - 1 && hasta[k] < s) k++
    const u = (s - hasta[k - 1]) / (hasta[k] - hasta[k - 1])
    return {
      x: puntos[k - 1].x + (puntos[k].x - puntos[k - 1].x) * u,
      y: puntos[k - 1].y + (puntos[k].y - puntos[k - 1].y) * u,
    }
  })
  return { muestras, largo }
}

const { muestras, largo } = trazar()

export const LARGO = largo

/** El punto del camino en `t`, de 0 (la calle) a 1 (la nube). */
export function punto<P extends Punto>(t: number, destino: P): P {
  const f = Math.min(1, Math.max(0, t)) * MUESTRAS
  const i = Math.min(MUESTRAS - 1, Math.floor(f))
  const u = f - i
  destino.x = muestras[i].x + (muestras[i + 1].x - muestras[i].x) * u
  destino.y = muestras[i].y + (muestras[i + 1].y - muestras[i].y) * u
  return destino
}

/** El `t` del camino más cercano a un punto. */
export function cerca(x: number, y: number): number {
  let mejor = 0
  let distancia = Infinity
  muestras.forEach((p, i) => {
    const d = Math.hypot(p.x - x, p.y - y)
    if (d < distancia) {
      distancia = d
      mejor = i
    }
  })
  return mejor / MUESTRAS
}

export type ParadaId =
  | 'inicio'
  | 'avaluz'
  | 'henry'
  | 'torre'
  | 'torneo'
  | 'inventario'
  | 'pomodoro'
  | 'gastos'
  | 'neurolead'
  | 'datos'
  | 'contacto'

export interface Encuadre {
  id: ParadaId
  /** Dónde se queda el personaje, siempre a un lado de lo que se mira. */
  t: number
  /** Centro de lo que debe verse, y cuánto mide. */
  x: number
  y: number
  ancho: number
  alto: number
  /** Distancia del camino, a cada lado, en la que la cámara ya se ocupa de esta parada. */
  alcance: number
}

/** Deja ver el nombre del piso de abajo, tallado en la tierra. */
const arriba = { y: S1 + 1.8, alto: 8.6, alcance: 0.028 }
const abajo = { y: S2 + 2.2, alto: 7.6, alcance: 0.028 }

export const ENCUADRES: readonly Encuadre[] = [
  { id: 'inicio', t: 0, x: -5.9, y: 3.2, ancho: 23.6, alto: 9, alcance: 0.09 },
  { id: 'avaluz', t: cerca(33.2, 0), x: 30.9, y: 2.2, ancho: 7.6, alto: 9, alcance: 0.028 },
  { id: 'henry', t: cerca(36, S1), x: 36.1, ancho: 8, ...arriba },
  { id: 'torre', t: cerca(23, S1), x: 26, ancho: 7.6, ...arriba },
  { id: 'torneo', t: cerca(20.9, S1), x: 18, ancho: 8, ...arriba },
  { id: 'inventario', t: cerca(13.9, S1), x: 11, ancho: 7.6, ...arriba },
  { id: 'pomodoro', t: cerca(7, S1), x: 5.2, ancho: 5.6, ...arriba },
  { id: 'gastos', t: cerca(8.7, S2), x: 7.3, ancho: 6.6, ...abajo },
  { id: 'neurolead', t: cerca(24, S2), x: 27.2, ancho: 7.8, ...abajo },
  { id: 'datos', t: cerca(36.3, S2), x: 38.9, ancho: 7.2, ...abajo },
  { id: 'contacto', t: 1, x: LX - 7.6, y: CIMA + 0.8, ancho: 14.4, alto: 11, alcance: 0.09 },
]

export function paradaEn(t: number): number {
  let cual = 0
  ENCUADRES.forEach((e, i) => {
    if (Math.abs(e.t - t) < Math.abs(ENCUADRES[cual].t - t)) cual = i
  })
  return cual
}
