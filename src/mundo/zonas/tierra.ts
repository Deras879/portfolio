import { Group, PlaneGeometry, SphereGeometry } from 'three'
import { ROTULOS } from '../../paradas.ts'
import { crearLetrero, letreroBilingue } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { BX, CIMA, HUECOS, LX, S1, S2 } from '../plano.ts'
import { crearAzar, Taller } from '../taller.ts'

const ESTRATOS = [-6, -13.5, -21]
/** Por debajo de aquí el ascensor aún espera al personaje. */
const EN_CABINA = LX - 0.5

/** El corte de tierra con sus salas vacías, las escaleras y el ascensor. */
export function crearTierra({ escena, materiales: { mate } }: Obra): Zona {
  const corte = new Taller()
  const xs = [...new Set([-70, 120, ...HUECOS.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b)
  const ys = [...new Set([-40, 0, ...ESTRATOS, ...HUECOS.flatMap((h) => [h[2], h[3]])])].sort((a, b) => a - b)
  const esHueco = (x: number, y: number, m = 0) =>
    HUECOS.some((h) => x > h[0] - m && x < h[1] + m && y > h[2] - m && y < h[3] + m)
  for (let j = 0; j < ys.length - 1; j++) {
    const cy = (ys[j] + ys[j + 1]) / 2
    const estrato = C.tierra[ESTRATOS.filter((e) => cy < e).length]
    let inicio: number | null = null
    for (let i = 0; i < xs.length; i++) {
      const lleno = i < xs.length - 1 && !esHueco((xs[i] + xs[i + 1]) / 2, cy)
      if (lleno) inicio ??= xs[i]
      else if (inicio !== null) {
        corte.caja(xs[i] - inicio, ys[j + 1] - ys[j], 6, estrato, (inicio + xs[i]) / 2, cy, -3, 0)
        inicio = null
      }
    }
  }
  corte.caja(400, 0.5, 30, C.pasto, 12, -0.24, -16, 0)
  for (const [a, b] of [[-70, BX - 1.1], [BX + 1.1, LX - 1.5], [LX + 1.5, 120]]) {
    corte.caja(b - a, 0.42, 6.3, C.pasto, (a + b) / 2, -0.2, -3, 0)
  }
  // Fondos y suelos: cada piso, su color.
  const pared = (x0: number, x1: number, y0: number, y1: number, color: string) =>
    corte.pieza(new PlaneGeometry(x1 - x0, y1 - y0), color, (x0 + x1) / 2, (y0 + y1) / 2, -5.6)
  pared(0, BX + 2, -9, -2.2, C.front)
  pared(0, 32, -18, -11.2, C.back)
  pared(32, LX + 1.5, -18, -11.2, C.datos)
  pared(BX - 1.1, BX + 1.1, -2.2, 0, C.tinta)
  pared(0, 2.2, -11.2, -9, C.tinta)
  pared(LX - 1.5, LX + 1.5, -11.2, 0, C.tinta)
  corte.caja(BX + 2, 0.3, 5.6, '#0f5f66', (BX + 2) / 2, S1 - 0.16, -2.95, 0)
  corte.caja(32, 0.3, 5.6, '#8d3320', 16, S2 - 0.16, -2.95, 0)
  corte.caja(LX - 30.5, 0.3, 5.6, '#1a2f86', (LX + 33.5) / 2, S2 - 0.16, -2.95, 0)
  corte.caja(1.7, 0.05, 1.7, C.tinta, 1.1, S1, -1.6, 0)

  const azar = crearAzar(7)
  for (let i = 0; i < 320; i++) {
    let x: number, y: number
    do {
      x = azar(-30, 76)
      y = azar(-30, -0.9)
    } while (esHueco(x, y, 0.45))
    const r = azar(0.06, 0.3)
    corte.pieza(new SphereGeometry(1, 10, 6), C.piedra, x, y, 0, {
      rz: azar(-0.6, 0.6),
      sx: r * azar(1, 1.8),
      sy: r,
      sz: 0.07,
    })
  }
  corte.malla(mate, escena)

  // Cada piso lleva su nombre tallado en la tierra que tiene encima.
  const talla = { alto: 1.35, canto: C.tinta, capas: 6, fondo: 0.2, ancho: 'expanded' } as const
  const mayus = (t: string) => t.toUpperCase()
  for (const x of [3.2, 16, 29]) crearLetrero(mayus(ROTULOS.frontend.es), escena, x, -1.42, 0.12, { ...talla, color: '#2fc4b8' })
  for (const x of [4.2, 19]) crearLetrero(mayus(ROTULOS.backend.es), escena, x, -10.42, 0.12, { ...talla, color: '#ff8148' })
  const datos = { es: mayus(ROTULOS.datos.es), en: mayus(ROTULOS.datos.en) }
  const idiomaDatos = letreroBilingue(datos, escena, 39.4, -10.42, 0.12, { ...talla, color: '#6f93ff' })

  const hierros = new Taller()
  const escalera = (x: number, y0: number, y1: number, z: number) => {
    for (const s of [-0.42, 0.42]) hierros.tubo(0.06, 0.06, y1 - y0, C.crema, x + s, (y0 + y1) / 2, z, 8)
    for (let y = y0 + 0.3; y < y1; y += 0.46) hierros.tubo(0.045, 0.045, 0.84, C.crema, x, y, z, 8, { rz: Math.PI / 2 })
  }
  escalera(BX, S1, 0.7, -2.1)
  escalera(1.1, S2, S1 + 0.5, -2.1)
  for (const z of [-0.5, -3.6]) {
    for (const x of [LX - 1.3, LX + 1.3]) hierros.tubo(0.09, 0.09, CIMA + 18.5, C.amarillo, x, (CIMA - 17.5) / 2, z, 8)
    for (let i = 1, y = 2; y < CIMA; y += 2.2, i++) {
      hierros.tubo(0.05, 0.05, 3.4, C.amarillo, LX, y, z, 6, { rz: i % 2 ? 0.87 : -0.87 })
    }
  }
  hierros.malla(mate, escena)

  const cabina = new Group()
  new Taller()
    .caja(2.4, 0.18, 2.6, C.rojo, 0, 0.05, 0)
    .caja(2.4, 0.18, 2.6, C.rojo, 0, 2.9, 0)
    .caja(2.4, 2.8, 0.1, C.crema, 0, 1.45, -1.25)
    .malla(mate, cabina)
  cabina.position.set(LX, S2, -2.05)
  escena.add(cabina)

  return {
    actualizar({ pos, t }) {
      const dentro = pos.x > EN_CABINA || t > 0.9
      cabina.position.y = (dentro ? Math.min(CIMA, Math.max(S2, pos.y)) : S2) - 0.08
    },
    idioma: idiomaDatos,
  }
}
