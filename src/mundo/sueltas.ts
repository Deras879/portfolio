import { Color, InstancedMesh, Object3D, type Scene, type Vector3 } from 'three'
import { C } from './paleta.ts'
import { S1, S2 } from './plano.ts'
import { crearAzar, Taller, type Materiales } from './taller.ts'

/** Cajas sin fijar: x, z, tamaño, color, piso y altura sobre él. */
const CAJAS: [number, number, number, string, number, number?][] = [
  [10.6, -4.4, 0.8, C.amarillo, S1],
  [22.6, -4.7, 0.7, C.crema, S1],
  [2.9, -4.6, 0.95, C.ambar, S2],
  [3.9, -4.7, 0.75, C.crema, S2],
  [3.15, -4.6, 0.65, C.rojo, S2, 0.96],
  [21.6, -0.75, 0.55, C.ambar, S2],
  [22.2, -0.95, 0.42, C.crema, S2],
  [33.6, -4.4, 0.9, '#6f93ff', S2],
  [45.6, -4.5, 1, '#6f93ff', S2],
  [45.4, -4.5, 0.7, C.crema, S2, 1],
]
const GRAVEDAD = 22

/** Las cajas dan un brinco cuando el personaje cae cerca o algo las sacude. */
export function crearSueltas(escena: Scene, { mate }: Materiales) {
  const azar = crearAzar(5)
  const taller = new Taller().caja(1, 1, 1, '#ffffff', 0, 0.5, 0, 0.07).caja(1.02, 0.14, 1.02, C.tinta, 0, 0.5, 0, 0.02)
  const malla = new InstancedMesh(taller.geometria(), mate, CAJAS.length)
  malla.castShadow = malla.receiveShadow = true
  const o = new Object3D()
  const cajas = CAJAS.map(([x, z, s, color, piso, alto = 0], i) => {
    malla.setColorAt(i, new Color(color))
    return { x, z, s, suelo: piso + alto, y: piso + alto, v: 0, giro: azar(-0.4, 0.4), brio: azar(0.75, 1.25) }
  })
  const colocar = (i: number) => {
    const c = cajas[i]
    o.position.set(c.x, c.y, c.z)
    o.rotation.y = c.giro
    o.scale.setScalar(c.s)
    o.updateMatrix()
    malla.setMatrixAt(i, o.matrix)
    malla.instanceMatrix.needsUpdate = true
  }
  cajas.forEach((_, i) => colocar(i))
  // Las matrices cambian poco y siempre cerca: se calcula una vez con holgura.
  malla.computeBoundingSphere()
  escena.add(malla)

  return {
    sacudir(pos: Vector3) {
      for (const c of cajas) {
        const d = Math.hypot(c.x - pos.x, c.suelo - pos.y)
        if (d < 9) c.v = (1 - d / 11) * 5.4 * c.brio
      }
    },
    actualizar(dt: number) {
      cajas.forEach((c, i) => {
        if (!c.v && c.y <= c.suelo) return
        c.v -= GRAVEDAD * dt
        c.y = Math.max(c.suelo, c.y + c.v * dt)
        if (c.y === c.suelo) c.v = c.v < -2.4 ? -c.v * 0.35 : 0
        colocar(i)
      })
    },
  }
}

export type Sueltas = ReturnType<typeof crearSueltas>
