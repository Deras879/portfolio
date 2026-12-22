import { Box3, CircleGeometry, Group, Mesh, MeshBasicMaterial, TorusGeometry, Vector3 } from 'three'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { PORTAL, S1 } from '../plano.ts'
import { amortiguar, lienzo2D, Taller } from '../taller.ts'

const GLOBO = { x: 38.4, z: -3.7 }
const REPOSO = 0.5

/** Los dos proyectos de Henry: el globo de Countries y el portal de Rick and Morty. */
export function crearHenry({ escena, materiales: { mate }, portal, pulsables, quieto }: Obra) {
  const fijo = new Taller()
    .caja(2.4, 0.9, 1.6, '#0c5f61', GLOBO.x, S1 + 0.45, GLOBO.z)
    .tubo(0.09, 0.09, 0.5, C.amarillo, GLOBO.x, S1 + 1.1, GLOBO.z)
    .caja(2.6, 0.35, 1.5, '#0c5f61', PORTAL.x, S1 + 0.17, PORTAL.z - 0.3)
    .pieza(new TorusGeometry(1.25, 0.2, 14, 48), C.crema, PORTAL.x, S1 + 1.75, PORTAL.z - 0.3, { sy: 1.12 })
  fijo.malla(mate, escena)

  const globo = new Group()
  const tierra = new Taller().bola(1.05, '#2f7fd6', 0, 0, 0)
  for (const [la, lo, s] of [[0.4, 0.2, 0.6], [-0.4, 0.6, 0.5], [0.5, 2, 0.7], [-0.1, 2.9, 0.55], [0.3, 4, 0.75], [-0.5, 4.9, 0.45], [0.9, 5.4, 0.4]]) {
    tierra.bola(s, '#7fce7a', 0.55 * Math.cos(la) * Math.cos(lo), Math.sin(la) * 0.55, 0.55 * Math.cos(la) * Math.sin(lo))
  }
  tierra.malla(mate, globo)
  globo.position.set(GLOBO.x, S1 + 2.25, GLOBO.z)
  globo.rotation.set(0, 0.6, 0.35)
  escena.add(globo)

  const { g, textura } = lienzo2D(512, 512)
  g.fillStyle = '#1f7a2e'
  g.fillRect(0, 0, 512, 512)
  g.translate(256, 256)
  g.lineCap = 'round'
  g.lineWidth = 34
  for (let brazo = 0; brazo < 5; brazo++) {
    g.beginPath()
    for (let i = 0; i < 90; i++) {
      const [a, r] = [brazo * 1.257 + i * 0.075, 6 + i * 2.9]
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.strokeStyle = brazo % 2 ? '#8be04a' : '#c8f56b'
    g.stroke()
  }
  const disco = new Mesh(new CircleGeometry(1.2, 48), new MeshBasicMaterial({ map: textura }))
  const marco = new Group()
  marco.position.set(PORTAL.x, S1 + 1.75, PORTAL.z - 0.28)
  marco.scale.y = 1.12
  marco.add(disco)
  escena.add(marco)

  pulsables.push(
    { parada: 'henry', accion: 'cruzar', caja: new Box3(new Vector3(PORTAL.x - 1.5, S1, -4), new Vector3(PORTAL.x + 1.5, S1 + 3.4, -3)) },
    { parada: 'henry', accion: 'girar', caja: new Box3(new Vector3(GLOBO.x - 1.2, S1, -4.8), new Vector3(GLOBO.x + 1.2, S1 + 3.4, -2.6)) },
  )

  let impulso = REPOSO
  const zona: Zona = {
    actualizar({ dt }) {
      if (quieto) return
      impulso = amortiguar(impulso, REPOSO, 0.9, dt)
      globo.rotation.y += impulso * dt
      disco.rotation.z -= dt * (portal.cruzando ? 7 : 1.1)
    },
  }
  return {
    zona,
    girar() {
      if (quieto) globo.rotation.y += 1.2
      else impulso = 16
    },
    /** Al caer cerca de él, el golpe también lo hace girar. */
    cerca: (pos: Vector3) => Math.hypot(pos.x - GLOBO.x, pos.y - S1) < 4,
  }
}
