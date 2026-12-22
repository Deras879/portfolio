import {
  Box3,
  CircleGeometry,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  MathUtils,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
  Vector3,
} from 'three'
import { HUECOS_AGENDA } from '../../logica/llamada.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { S2 } from '../plano.ts'
import { amortiguar, Taller } from '../taller.ts'

const X = 27.4
const LIBRE = new Color('#d9c3a0')
const entre = (x: number, a: number, b: number) =>
  MathUtils.smoothstep(x, a, a + 0.18) * (1 - MathUtils.smoothstep(x, b, b + 0.18))

/** NeuroLead: el teléfono suena, la centralita contesta y la agenda se llena. */
export function crearNeurolead({ escena, materiales: { mate }, llamada, pulsables, quieto }: Obra): Zona {
  const zona = new Group()
  zona.position.set(X, S2, -3.4)
  escena.add(zona)
  pulsables.push({
    parada: 'neurolead',
    accion: 'llamar',
    caja: new Box3(new Vector3(X - 2.7, S2, -5.2), new Vector3(X + 3.3, S2 + 5.6, -2.5)),
  })

  const fijo = new Taller()
    .caja(5.2, 0.95, 1.5, C.crema, 0, 0.48, 0, 0.16)
    .caja(5.3, 0.16, 1.6, '#5e1f14', 0, 0.98, 0, 0.05)
    .caja(1.3, 0.42, 0.95, C.rojo, -1.6, 1.27, 0.1, 0.16)
    .tubo(0.27, 0.27, 0.08, C.crema, -1.6, 1.5, 0.2, 20, { rx: 0.2 })
    // La agenda de la pared.
    .caja(3.1, 2.5, 0.14, C.crema, 1.7, 4.15, -1.7)
    .caja(3.1, 0.52, 0.18, C.rojo, 1.7, 5.2, -1.69, 0.05)
  for (const x of [0.7, 2.7]) fijo.tubo(0.06, 0.06, 0.4, C.tinta, x, 5.45, -1.62, 8)
  fijo.malla(mate, zona)

  const auricular = new Group()
  const mango = new Taller().caja(1.45, 0.2, 0.3, C.rojo, 0, 0.1, 0, 0.1)
  for (const s of [-0.6, 0.6]) mango.tubo(0.21, 0.25, 0.26, C.rojo, s, -0.05, 0)
  mango.malla(mate, auricular)
  zona.add(auricular)

  // Quien contesta es una centralita con cara, no una persona.
  const robot = new Group()
  const cabeza = new Taller()
    .caja(1.7, 1.25, 1.1, '#fff6e6', 0, 0.62, 0, 0.3)
    .caja(1.36, 0.86, 0.1, C.tinta, 0, 0.66, 0.53, 0.2)
    .tubo(0.16, 0.24, 0.5, C.tinta, 0, -0.15, 0)
    .pieza(new TorusGeometry(0.95, 0.07, 8, 32, Math.PI), C.rojo, 0, 0.72, 0, { sy: 0.72 })
  for (const s of [-1, 1]) cabeza.tubo(0.3, 0.3, 0.2, C.rojo, s * 0.92, 0.66, 0, 24, { rz: Math.PI / 2 })
  cabeza.malla(mate, robot)
  const brillo = new MeshBasicMaterial({ color: C.pantalla })
  const ojos = new Taller()
  for (const x of [-0.32, 0.32]) ojos.pieza(new CircleGeometry(0.13, 24), C.pantalla, x, 0, 0)
  const mirada = ojos.malla(brillo, robot, false)
  mirada.position.set(0, 0.8, 0.6)
  const boca = new InstancedMesh(new Taller().caja(0.07, 0.3, 0.02, C.pantalla, 0, 0, 0, 0).geometria(), brillo, 7)
  boca.frustumCulled = false
  robot.add(boca)
  robot.position.set(0.85, 1.5, -0.1)
  zona.add(robot)

  const bocadillo = (x: number, color: string, pico: number) => {
    const t = new Taller()
      .caja(1.35, 0.72, 0.16, color, 0, 0, 0, 0.22)
      .pieza(new ConeGeometry(0.17, 0.36, 3), color, pico, -0.44, 0, { rz: Math.PI })
    for (const k of [-0.3, 0, 0.3]) t.bola(0.08, C.tinta, k, 0, 0.09)
    const malla = t.malla(mate, zona)
    malla.position.set(x, 3, 0.35)
    return (tamano: number) => {
      malla.visible = tamano > 0.01
      malla.scale.setScalar(Math.max(0.01, tamano))
    }
  }
  const vozPersona = bocadillo(-1.55, C.amarillo, -0.35)
  const vozIA = bocadillo(-0.1, C.pantalla, 0.35)

  const huecos = new InstancedMesh(
    new Taller().caja(0.6, 0.42, 0.08, '#ffffff', 0, 0, 0, 0.04).geometria(),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    HUECOS_AGENDA,
  )
  huecos.receiveShadow = true
  zona.add(huecos)
  const o = new Object3D()
  const tono = new Color()
  let salto = 0
  const pintarHueco = (i: number, ocupado: boolean, tamano = 1) => {
    o.position.set(0.65 + (i % 4) * 0.7, 4.6 - Math.floor(i / 4) * 0.55, -1.6)
    o.scale.setScalar(tamano)
    o.updateMatrix()
    huecos.setMatrixAt(i, o.matrix)
    huecos.setColorAt(i, ocupado ? tono.set(i % 3 === 1 ? C.back : C.front) : LIBRE)
    huecos.instanceMatrix.needsUpdate = true
    huecos.instanceColor!.needsUpdate = true
  }
  for (let i = 0; i < HUECOS_AGENDA; i++) pintarHueco(i, llamada.citas.has(i))

  let alza = 0
  let previo: number | null = null
  return {
    actualizar({ dt, seg }) {
      const { fase, segundos: s, hueco } = llamada
      const habla = s < 0 ? 0 : entre(s, 2.6, 3.5) + entre(s, 3.8, 4.4) + entre(s, 5.8, 6.6)
      const pregunta = s < 0 ? 0 : entre(s, 1.9, 2.5) + entre(s, 3.4, 3.8)
      const descolgado = fase && fase !== 'suena' && s < 6.6 ? 1 : 0

      // Primero parpadea el hueco candidato; al agendar, se queda y da un salto.
      const citada = hueco !== null && llamada.citas.has(hueco)
      if (hueco !== null && (fase || salto > 0.01)) {
        if (previo !== hueco && citada) {
          previo = hueco
          salto = 1
        }
        salto = amortiguar(salto, 0, 3.4, dt)
        const parpadea = fase === 'busca' && (quieto || Math.sin(s * 14) > 0)
        pintarHueco(hueco, citada || parpadea, quieto ? 1 : 1 + Math.sin(salto * Math.PI) * 0.45)
      }

      const suena = fase === 'suena' && !quieto ? 1 : 0
      alza = quieto ? descolgado : amortiguar(alza, descolgado, 9, dt)
      auricular.position.set(-1.6, 1.78 + alza * 0.75 + suena * Math.abs(Math.sin(seg * 9)) * 0.08, 0.1)
      auricular.rotation.z = Math.sin(seg * 52) * 0.07 * suena + alza * 0.35
      const vivo = quieto ? 0 : 1
      robot.rotation.z = vivo * (Math.sin(seg * 1.7) * 0.02 + habla * Math.sin(seg * 9) * 0.03)
      robot.position.y = 1.5 + vivo * Math.sin(salto * Math.PI) * 0.35
      mirada.scale.y = vivo && seg % 3.7 < 0.12 ? 0.12 : 1
      for (let i = 0; i < 7; i++) {
        o.position.set((i - 3) * 0.12, 0.45, 0.6)
        o.scale.set(1, 0.18 + habla * (vivo ? Math.abs(Math.sin(seg * 11 + i * 1.3)) * 0.95 : 0.3 + (i % 3) * 0.25), 1)
        o.updateMatrix()
        boca.setMatrixAt(i, o.matrix)
      }
      boca.instanceMatrix.needsUpdate = true
      vozPersona(quieto ? Math.round(pregunta) : pregunta)
      vozIA(quieto ? Math.round(habla) : habla)
    },
  }
}
