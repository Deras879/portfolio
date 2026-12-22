import { BoxGeometry, Color, InstancedMesh, MeshStandardMaterial, Object3D } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { CAJONES } from '../../logica/peticiones.ts'
import type { Obra, Zona } from '../obra.ts'
import { BASE } from '../paquetes.ts'
import { C } from '../paleta.ts'
import { S2 } from '../plano.ts'
import { amortiguar, crearAzar, Taller } from '../taller.ts'

const PISOS = 4
const POR_PISO = CAJONES / PISOS
const APAGADO = new Color(C.apagado)
/** Por encima de 1 para que parezca luz y no pintura. */
const ENCENDIDO = new Color(C.luz).multiplyScalar(2.1)
const ALARMA = new Color(C.alerta).multiplyScalar(1.6)

/** El piso azul: un archivo de cajones que se enciende con cada gasto. */
export function crearDatos({ escena, materiales: { mate }, peticiones, quieto }: Obra) {
  const azar = crearAzar(3)
  const total = 160
  const pared = new InstancedMesh(new RoundedBoxGeometry(1.02, 0.56, 0.2, 2, 0.05), new MeshStandardMaterial({ color: '#3f66d6', roughness: 0.85 }), total)
  const tiradores = new InstancedMesh(new BoxGeometry(0.3, 0.07, 0.08), new MeshStandardMaterial({ color: C.crema, roughness: 0.85 }), total)
  const o = new Object3D()
  for (let n = 0; n < total; n++) {
    o.position.set(32.8 + Math.floor(n / 10) * 1.12, S2 + 0.4 + (n % 10) * 0.64, -5.5 + (azar() > 0.9 ? 0.22 : 0))
    o.updateMatrix()
    pared.setMatrixAt(n, o.matrix)
    o.position.z += 0.12
    o.updateMatrix()
    tiradores.setMatrixAt(n, o.matrix)
  }
  pared.receiveShadow = true
  escena.add(pared, tiradores)

  const torre = new Taller()
  for (let i = 0; i < PISOS; i++) {
    torre
      .tubo(2.3, 2.3, 0.98, '#7f9dff', BASE.x, S2 + 0.6 + i * 1.16, BASE.z, 64)
      .tubo(2.36, 2.36, 0.16, C.crema, BASE.x, S2 + 1.15 + i * 1.16, BASE.z, 64)
  }
  torre.tubo(0.5, 0.62, 0.45, C.crema, BASE.x, S2 + 4.95, BASE.z).malla(mate, escena)

  const frentes = new InstancedMesh(
    new Taller().caja(0.46, 0.56, 0.5, '#ffffff', 0, 0, -0.18, 0.05).geometria(),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    CAJONES,
  )
  const asas = new InstancedMesh(new Taller().caja(0.18, 0.06, 0.06, C.crema, 0, 0, 0.1, 0.02).geometria(), mate, CAJONES)
  frentes.castShadow = frentes.receiveShadow = true
  escena.add(frentes, asas)

  // Cada gasto cae en un cajón distinto, primero los de delante.
  const cajones = Array.from({ length: CAJONES }, (_, n) => ({
    angulo: -1.08 + (n % POR_PISO) * 0.27,
    y: S2 + 0.58 + Math.floor(n / POR_PISO) * 1.16,
    turno: Math.abs(-1.08 + (n % POR_PISO) * 0.27) + ((n * 7) % 5) * 0.3,
    sale: 0,
    luz: 0,
    lleno: false,
  }))
  const orden = [...cajones].sort((a, b) => a.turno - b.turno)
  let guardados = 0
  let alarma = 0
  const tono = new Color()

  const colocar = (n: number) => {
    const c = cajones[n]
    const fuera = quieto ? (c.sale > 0.3 ? 0.35 : 0) : Math.sin(Math.min(1, c.sale) * Math.PI) * 0.55
    o.position.set(BASE.x + Math.sin(c.angulo) * (2.3 + fuera), c.y, BASE.z + Math.cos(c.angulo) * (2.3 + fuera))
    o.rotation.y = c.angulo
    o.updateMatrix()
    frentes.setMatrixAt(n, o.matrix)
    asas.setMatrixAt(n, o.matrix)
    frentes.setColorAt(n, tono.lerpColors(APAGADO, ENCENDIDO, c.luz).lerp(ALARMA, alarma * (c.lleno ? 0.85 : 0.35)))
  }
  const enviar = () => {
    frentes.instanceMatrix.needsUpdate = asas.instanceMatrix.needsUpdate = true
    frentes.instanceColor!.needsUpdate = true
  }
  cajones.forEach((_, n) => colocar(n))
  enviar()

  const zona: Zona = {
    actualizar({ dt }) {
      while (guardados < peticiones.guardados) {
        const c = orden[guardados++ % CAJONES]
        c.sale = 1
        c.lleno = true
      }
      const alerta = alarma > 0
      alarma = alarma < 0.01 ? 0 : amortiguar(alarma, 0, 3, dt)
      let cambia = false
      cajones.forEach((c, n) => {
        const meta = c.lleno ? 1 : 0
        if (!alerta && c.sale === 0 && c.luz === meta) return
        c.sale = c.sale < 0.002 ? 0 : amortiguar(c.sale, 0, 1.5, dt)
        c.luz = Math.abs(meta - c.luz) < 0.01 ? meta : amortiguar(c.luz, meta, 8, dt)
        colocar(n)
        cambia = true
      })
      if (cambia) enviar()
    },
  }
  return {
    zona,
    /** Alguien ha probado a borrarlo todo: los cajones se ponen en guardia. */
    denegar() {
      alarma = 1
    },
  }
}
