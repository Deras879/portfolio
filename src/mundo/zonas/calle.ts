import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { crearLetrero } from '../letreros.ts'
import type { Obra } from '../obra.ts'
import { C } from '../paleta.ts'
import { crearAzar, lienzo2D, Taller } from '../taller.ts'

/** El atardecer del llano, el nombre en grande y la calle de AVALUZ. */
export function crearCalle({ escena, materiales: { mate, plano }, luces }: Obra) {
  const { g, textura } = lienzo2D(8, 512)
  const cielo = g.createLinearGradient(0, 0, 0, 512)
  cielo.addColorStop(0, C.cielo[0])
  cielo.addColorStop(0.5, C.cielo[1])
  cielo.addColorStop(0.82, C.cielo[2])
  g.fillStyle = cielo
  g.fillRect(0, 0, 8, 512)
  const telon = new Mesh(new PlaneGeometry(420, 130), new MeshBasicMaterial({ map: textura }))
  telon.position.set(12, 34, -110)
  escena.add(telon)

  const azar = crearAzar(7)
  const lejos = new Taller().pieza(new CircleGeometry(13, 64), C.sol, 34, 13, -100)
  for (const [z, color, n, escala, hueco] of [[-70, C.lejos, 9, 1.7, 15], [-34, C.medio, 11, 1, 9]] as const) {
    lejos.pieza(new BoxGeometry(320, 12, 1), color, 12, -5.4, z)
    for (let i = 0; i < n; i++) {
      palma(lejos, 12 + (i - n / 2) * hueco + azar(-3, 3), 0.4, z + 1, escala * azar(0.8, 1.35), color)
    }
  }
  lejos.malla(plano, escena, false)

  const titulo = { alto: 3.5, color: C.crema, canto: C.rojo, capas: 64, fondo: 1.4 }
  crearLetrero('DERYAM', escena, -14.6, 5.45, -3.6, titulo)
  crearLetrero('CÁRDENAS', escena, -14.6, 1.8, -3.6, titulo)

  const calle = new Taller()
  const ventanas = new Taller()
  const casa = (x: number, w: number, h: number, color: string, techo: string) => {
    const dibujar = (t: Taller, que: () => void) => t.dentro(x, 0, -4.4, que)
    dibujar(calle, () => {
      calle.caja(w, h, 3, color, 0, h / 2, 0)
      const f = new Shape()
      f.moveTo(-w / 2 - 0.4, 0)
      f.lineTo(0, 1.5)
      f.lineTo(w / 2 + 0.4, 0)
      calle.pieza(new ExtrudeGeometry(f, { depth: 3.6, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06 }), techo, 0, h, -1.8)
      calle.caja(0.9, 1.7, 0.1, C.tinta, -w / 2 + 0.9, 0.85, 1.52)
      for (const vx of [0.1, 1.35]) calle.caja(0.95, 0.95, 0.08, C.crema, vx, 1.45, 1.5)
    })
    dibujar(ventanas, () => {
      for (const vx of [0.1, 1.35]) ventanas.caja(0.76, 0.76, 0.1, C.luz, vx, 1.45, 1.53, 0.03)
    })
  }
  casa(14.6, 4.2, 2.6, '#f2a65a', C.rojo)
  casa(20.4, 4.4, 3, C.crema, '#19776f')
  casa(26, 3.6, 2.4, '#e87a5d', C.amarillo)
  ventanas.malla(luces.crear(C.luz, 'avaluz', 1.6), escena)

  const pilotos = new Taller()
  for (const x of [11.4, 23.4]) {
    calle
      .tubo(0.11, 0.14, 6.4, '#5a2b3c', x, 3.2, -1.9, 12)
      .caja(1.7, 0.16, 0.16, '#5a2b3c', x, 5.9, -1.9)
      .caja(0.5, 0.8, 0.4, C.tinta, x, 4.4, -1.6)
    pilotos.caja(0.16, 0.16, 0.06, C.verde, x, 4.55, -1.38)
  }
  pilotos.malla(luces.crear(C.verde, 'avaluz', 3), escena)

  const colgar = (a: [number, number, number], b: [number, number, number], caida: number, color: string, r = 0.035) => {
    const [i, f] = [new Vector3(...a), new Vector3(...b)]
    const m = i.clone().lerp(f, 0.5)
    m.y -= caida
    calle.pieza(new TubeGeometry(new QuadraticBezierCurve3(i, m, f), 24, r, 6), color)
  }
  for (const d of [-0.6, 0.6]) colgar([11.4 + d, 6, -1.9], [23.4 + d, 6, -1.9], 1.3, C.tinta)
  colgar([11.4, 4.6, -1.7], [14.6, 3.6, -2.9], 0.5, C.amarillo, 0.05)
  colgar([23.4, 4.6, -1.7], [20.6, 3.8, -2.9], 0.5, C.amarillo, 0.05)
  colgar([23.4, 4.6, -1.7], [26, 3.4, -2.9], 0.4, C.amarillo, 0.05)
  palma(calle, 9, 0, -9, 1.35, C.palma)
  palma(calle, 31.8, 0, -10, 1.5, C.palma)
  palma(calle, -19, 0, -8, 1.6, C.palma)

  // La furgoneta de la fibra.
  calle.dentro(17.6, 0, -3.1, () => {
    calle
      .caja(4.4, 1.9, 1.9, C.crema, 0, 1.45, 0, 0.3)
      .caja(4.42, 0.4, 1.94, C.rojo, 0, 0.95, 0, 0.1)
      .caja(1.1, 0.8, 1.96, '#2b4a5c', 1.4, 1.75, 0, 0.15)
    for (const x of [-1.35, 1.35]) {
      for (const z of [-0.8, 0.8]) {
        calle.tubo(0.45, 0.45, 0.35, C.tinta, x, 0.45, z, 28, { rx: Math.PI / 2 })
        calle.tubo(0.2, 0.2, 0.37, C.crema, x, 0.45, z, 20, { rx: Math.PI / 2 })
      }
    }
  }, { sx: 0.92, sy: 0.92, sz: 0.92 })
  crearLetrero('AVALUZ', escena, 15.86, 1.62, -2.2, { alto: 0.5, color: C.tinta })

  // La boca de registro por la que se baja.
  calle.pieza(new TorusGeometry(1, 0.13, 10, 40), C.amarillo, 30, 0.06, -1.6, { rx: Math.PI / 2 })
  for (const x of [28.4, 31.6]) {
    calle.pieza(new ConeGeometry(0.3, 0.85, 20), C.rojo, x, 0.45, -0.7).tubo(0.17, 0.2, 0.14, C.crema, x, 0.45, -0.7)
  }
  calle.malla(mate, escena)
}

/** Morichal: la palma del llano. */
function palma(taller: Taller, x: number, y: number, z: number, s: number, color: string) {
  taller.dentro(x, y, z, () => {
    taller.tubo(0.13, 0.2, 5, color, 0, 2.5, 0, 10)
    for (let i = 0; i < 9; i++) {
      const a = -0.5 + (i / 8) * (Math.PI + 1)
      const hoja = new Shape()
      hoja.moveTo(0, 0)
      hoja.quadraticCurveTo(1.1, 0.75, 2.3, -0.25)
      hoja.quadraticCurveTo(1, 0.2, 0, 0)
      taller.pieza(new ShapeGeometry(hoja, 8), color, 0, 5, i * 0.02, { rz: a, sy: Math.cos(a) < 0 ? -1 : 1 })
    }
  }, { sx: s, sy: s, sz: s })
}
