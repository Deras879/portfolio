import { Group, MathUtils, PointLight, SphereGeometry, type Scene, type Vector3 } from 'three'
import { C } from './paleta.ts'
import { CIMA, LX, S2 } from './plano.ts'
import { LARGO, punto } from './recorrido.ts'
import { amortiguar, Taller, type Materiales } from './taller.ts'

const PIEL = '#c98d63'
const TAMANO = 1.12
const ALTURA_SALTO = 1.1

/** Fuera del camino: cruzando el portal o de visita en el 602. */
export interface Desvio {
  x: number
  y: number
  z: number
  /** Hacia dónde mira. */
  giro: number
  /** De 0, parado, a 1, andando. */
  ritmo: number
}

interface Marcha {
  t: number
  /** Cuánto ha cambiado `t` desde el fotograma anterior. */
  dt: number
  delta: number
  seg: number
  pos: Vector3
  desvio: Desvio | null
  /** Respecto a su altura normal. */
  tamano: number
}

/** El técnico: casco amarillo, chaleco y el carrete de cable a la espalda. */
export function crearPersonaje(escena: Scene, { mate }: Materiales, quieto: boolean) {
  const yo = new Group()
  yo.scale.setScalar(TAMANO)
  escena.add(yo)
  const cuerpo = new Group()
  yo.add(cuerpo)

  const tronco = new Taller()
    .caja(0.74, 0.78, 0.48, C.rojo, 0, 1.02, 0, 0.2)
    .caja(0.76, 0.1, 0.5, C.luz, 0, 0.98, 0, 0.04)
  for (const x of [-0.2, 0.2]) tronco.caja(0.1, 0.72, 0.5, C.luz, x, 1.06, 0.005, 0.04)
  tronco
    .dentro(0, 1.72, 0, () => {
      tronco.bola(0.38, PIEL, 0, 0, 0).bola(0.06, PIEL, 0, -0.07, 0.38)
      for (const x of [-0.13, 0.13]) tronco.bola(0.048, C.tinta, x, 0, 0.355)
      tronco
        .pieza(new SphereGeometry(0.44, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), C.amarillo, 0, 0.09, 0)
        .tubo(0.52, 0.52, 0.06, C.amarillo, 0, 0.1, 0.05, 28, { sz: 1.08 })
        .caja(0.12, 0.1, 0.8, C.amarillo, 0, 0.5, 0, 0.05)
    })
    .malla(mate, cuerpo)

  const miembro = (x: number, y: number, montar: (t: Taller) => void) => {
    const taller = new Taller()
    montar(taller)
    const m = taller.malla(mate, cuerpo)
    m.position.set(x, y, 0)
    return m
  }
  const [piernaI, piernaD] = [-0.17, 0.17].map((x) =>
    miembro(x, 0.64, (t) => t.capsula(0.14, 0.36, '#27466b', 0, -0.236, 0).caja(0.27, 0.17, 0.42, C.tinta, 0, -0.56, 0.06, 0.07)),
  )
  const [brazoI, brazoD] = [-0.45, 0.45].map((x) =>
    miembro(x, 1.32, (t) => t.capsula(0.11, 0.34, C.rojo, 0, -0.214, 0).bola(0.125, PIEL, 0, -0.5, 0)),
  )
  const carrete = new Taller()
  for (const x of [-0.2, 0.2]) carrete.tubo(0.42, 0.42, 0.07, C.crema, x, 0, 0, 24, { rz: Math.PI / 2 })
  carrete.tubo(0.33, 0.33, 0.36, C.amarillo, 0, 0, 0, 24, { rz: Math.PI / 2 }).caja(0.38, 0.07, 0.5, C.tinta, 0, 0, 0, 0)
  const bobina = carrete.malla(mate, cuerpo)
  bobina.position.set(0, 1.08, -0.46)

  const linterna = new PointLight('#ffe3a8', 0, 11, 1.4)
  escena.add(linterna)

  let salto = 0
  let aplasta = 0
  let giro = 0.9
  let paso = 0
  let marcha = 0
  const prox = { x: 0, y: 0 }

  return {
    raiz: yo,
    saltar() {
      if (salto <= 0 && !quieto) salto = 1
    },
    /** Devuelve `true` en el momento de aterrizar. */
    actualizar({ t, dt, delta, seg, pos, desvio, tamano }: Marcha): boolean {
      const avance = delta * LARGO
      punto(t + 0.002, prox)
      const [dx, dy] = [prox.x - pos.x, prox.y - pos.y]
      const enAscensor = pos.x > LX - 0.6 && pos.y > S2 + 0.05 && pos.y < CIMA
      const trepa = !desvio && Math.abs(dy) > Math.abs(dx) && !enAscensor
      const ritmo = desvio ? desvio.ritmo : dt ? Math.min(1, Math.abs(avance) / dt / 3) : 0
      marcha = quieto ? 0 : amortiguar(marcha, ritmo, 10, dt)

      const atras = avance < -0.0005 ? -1 : 1
      const sentido = (t > 0.999 ? -1 : dx >= 0 ? 1 : -1) * atras
      const mira = desvio ? desvio.giro : enAscensor ? 0 : trepa ? Math.PI : sentido * MathUtils.lerp(0.55, 1.15, marcha)
      giro = quieto ? mira : amortiguar(giro, mira, 9, dt)
      if (desvio) paso += desvio.ritmo * dt * 11
      else if (!enAscensor) paso += Math.abs(avance) * 2.6
      const o = Math.sin(paso) * marcha

      const antes = salto
      salto = Math.max(0, salto - dt * 2.1)
      const aterriza = antes > 0 && salto === 0
      if (aterriza) aplasta = 1
      aplasta = amortiguar(aplasta, 0, 12, dt)
      const { x, y, z } = desvio ?? pos
      yo.position.set(x, y + Math.sin(salto * Math.PI) * ALTURA_SALTO, z - (trepa ? 0.35 : 0))
      yo.visible = tamano > 0.01
      const s = TAMANO * Math.max(0.01, tamano)
      yo.scale.set(s * (1 + aplasta * 0.1), s * (1 - aplasta * 0.14), s * (1 + aplasta * 0.1))
      cuerpo.rotation.y = giro
      cuerpo.position.y = Math.abs(Math.cos(paso)) * 0.07 * marcha + (quieto ? 0 : Math.sin(seg * 2.2) * 0.012)
      const [piernas, brazos] = trepa ? [-0.5, -2.5] : [0, 0]
      piernaI.rotation.x = piernas + o * (trepa ? -0.6 : 0.85)
      piernaD.rotation.x = piernas - o * (trepa ? -0.6 : 0.85)
      brazoI.rotation.x = brazos + o * (trepa ? 0.5 : -0.8)
      brazoD.rotation.x = brazos - o * (trepa ? 0.5 : -0.8)
      // En la nube, saluda.
      const saluda = t > 0.992 && !desvio
      if (saluda) brazoD.rotation.x = 0
      brazoD.rotation.z = saluda ? 2.6 + (quieto ? 0 : Math.sin(seg * 7) * 0.3) : 0
      bobina.rotation.x -= avance * 2

      linterna.position.set(pos.x, pos.y + 2.2, 1.2)
      linterna.intensity = amortiguar(linterna.intensity, pos.y < -1 && pos.y > S2 - 1 ? 14 : 0, quieto ? 99 : 4, dt)
      return aterriza
    },
  }
}
