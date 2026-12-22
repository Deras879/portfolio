import { CubicBezierCurve3, Vector3 } from 'three'

/**
 * Anatomía de un cable real de 144 fibras: 12 tubos de 12 hebras, con el código
 * de colores TIA-598. Coordenadas locales: la boca de la funda está en el
 * origen y el cable sale hacia +Y.
 */
const COLORES = [
  0x1f6fc4, 0xf07d1a, 0x2f9e4f, 0x8a5a34, 0x7b8a92, 0xf4f6f2,
  0xd8262e, 0x1d2324, 0xf7d417, 0x7c4fa3, 0xf2a0b4, 0x3cc4c9,
]
const HEBRAS_POR_TUBO = 12

export const RADIO_FUNDA = 0.4
export const RADIO_TUBO = 0.082

export interface Tubo {
  curva: CubicBezierCurve3
  color: number
}

export interface Hebra {
  curva: CubicBezierCurve3
  color: number
  radio: number
  /** Desfase, de 0 a 1, del pulso de luz. */
  fase: number
  /** Segundos entre pulsos. */
  periodo: number
}

/** Azar con semilla (mulberry32): el haz es siempre el mismo. */
function crearAzar(semilla: number) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function crearCable(): { tubos: Tubo[]; hebras: Hebra[] } {
  const azar = crearAzar(598)
  const tubos: Tubo[] = []
  const hebras: Hebra[] = []

  COLORES.forEach((color, i) => {
    const angulo = (i / COLORES.length) * Math.PI * 2
    const fuera = new Vector3(Math.cos(angulo), 0, Math.sin(angulo))
    const largo = 0.55 + azar() * 0.75
    const base = fuera.clone().multiplyScalar(RADIO_FUNDA - RADIO_TUBO - 0.03)
    const punto = (alto: number, abre: number) =>
      base.clone().addScaledVector(fuera, abre).setY(alto)
    const curva = new CubicBezierCurve3(
      punto(-0.4, 0),
      punto(largo * 0.35, 0),
      punto(largo * 0.7, largo * 0.12),
      punto(largo, largo * 0.34),
    )
    tubos.push({ curva, color })

    const salida = curva.getTangent(1)
    for (let j = 0; j < HEBRAS_POR_TUBO; j++) {
      const giro = azar() * Math.PI * 2
      const r = Math.sqrt(azar())
      const lado = new Vector3(Math.cos(giro) * r, 0, Math.sin(giro) * r)
      const l = 2.2 + azar() * 4.2
      const inicio = curva.getPoint(0.96).addScaledVector(lado, RADIO_TUBO * 0.6)
      const en = (avance: number, abre: number, cae: number) =>
        inicio
          .clone()
          .addScaledVector(salida, l * avance)
          .addScaledVector(lado, l * abre)
          .add(new Vector3(0, -cae * l, 0))
      hebras.push({
        curva: new CubicBezierCurve3(
          inicio,
          en(0.34, 0.02, 0),
          en(0.68, 0.2, 0),
          en(0.9, 0.55, 0.04 + azar() * 0.22),
        ),
        color,
        radio: 0.011 + azar() * 0.007,
        fase: azar(),
        periodo: 3.5 + azar() * 4.5,
      })
    }
  })

  return { tubos, hebras }
}
