import { Box3, Color, Group, InstancedMesh, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, TorusGeometry, Vector2, Vector3 } from 'three'
import type { Idioma } from '../../idioma.ts'
import { marcador } from '../../paradas.ts'
import { crearRotulo } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { S1 } from '../plano.ts'
import { amortiguar, crearAzar, lienzo2D, Taller } from '../taller.ts'

const X = 17.4
const Z = -3.7
const PUNTO = new Vector3(0.1, 0.42, 1.5)
const PAPELES = 46

/** La portería del torneo: con tres goles sale la copa. */
export function crearZonaTorneo({ escena, materiales: { mate }, torneo, pulsables, quieto }: Obra): Zona {
  const zona = new Group()
  zona.position.set(X, S1, Z)
  escena.add(zona)
  pulsables.push({ parada: 'torneo', accion: 'tirar', caja: new Box3(new Vector3(X - 2.6, S1, Z - 1.3), new Vector3(X + 2.6, S1 + 3.8, Z + 1.8)) })

  const campo = new Taller().caja(6.4, 0.14, 3.6, C.cesped, 0, 0.07, 0.3, 0.05)
  for (let i = 0; i < 4; i++) campo.caja(0.8, 0.02, 3.5, '#4cae60', -2.4 + i * 1.6, 0.15, 0.3, 0)
  for (const x of [-2.1, 2.1]) campo.tubo(0.08, 0.08, 2.5, C.crema, x, 1.3, -1.1, 12)
  campo
    .tubo(0.08, 0.08, 4.3, C.crema, 0, 2.55, -1.1, 12, { rz: Math.PI / 2 })
    .caja(2.9, 0.8, 0.12, C.tinta, 0, 3.35, -1.75, 0.1)
    .malla(mate, zona)
  const rotular = crearRotulo(2.7, 0.62, zona, 0, 3.35, -1.65)

  const { g, textura } = lienzo2D(512, 300)
  g.strokeStyle = 'rgba(255,241,214,.65)'
  g.lineWidth = 3
  for (let i = 0; i <= 512; i += 26) {
    g.moveTo(i, 0)
    g.lineTo(i, 300)
    g.moveTo(0, i)
    g.lineTo(512, i)
  }
  g.stroke()
  const red = new Mesh(new PlaneGeometry(4.2, 2.4), new MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false }))
  red.position.set(0, 1.35, -1.5)
  red.renderOrder = 2
  zona.add(red)

  // El portero es un guante con ojos.
  const guante = new Taller().caja(0.95, 1.15, 0.3, C.amarillo, 0, 0.6, 0, 0.2)
  for (const x of [-0.34, 0, 0.34]) guante.caja(0.26, 0.5, 0.26, C.amarillo, x, 1.28, 0, 0.12)
  for (const x of [-0.18, 0.18]) guante.bola(0.07, C.tinta, x, 0.7, 0.17)
  const portero = guante.malla(mate, zona)
  portero.position.set(0, 0.14, -0.9)

  const cuero = new Taller().bola(0.27, C.crema, 0, 0, 0)
  for (const [x, y, z] of [[0, 0, 1], [0, 1, 0.2], [0.9, -0.3, 0.3], [-0.9, -0.3, 0.3], [0, -0.8, -0.6], [0, 0.4, -0.9]]) {
    const v = new Vector3(x, y, z).normalize().multiplyScalar(0.2)
    cuero.bola(0.1, C.tinta, v.x, v.y, v.z)
  }
  const balon = cuero.malla(mate, zona)
  balon.position.copy(PUNTO)

  const perfil = [[0, 0], [0.42, 0], [0.42, 0.14], [0.12, 0.24], [0.1, 0.55], [0.46, 0.85], [0.52, 1.35], [0.44, 1.35], [0.38, 0.9], [0, 0.7]]
  const orfebre = new Taller().pieza(new LatheGeometry(perfil.map(([x, y]) => new Vector2(x, y)), 36), '#ffd45e')
  for (const s of [-1, 1]) orfebre.pieza(new TorusGeometry(0.26, 0.055, 8, 22), '#ffd45e', s * 0.58, 1.02, 0, { sy: 1.25 })
  const oro = new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35, emissive: '#a86400', emissiveIntensity: 0.35 })
  const copa = orfebre.malla(oro, zona)
  copa.position.set(0, 3.85, -1.4)
  copa.visible = false

  const azar = crearAzar(23)
  const confeti = new InstancedMesh(new Taller().caja(0.13, 0.2, 0.02, '#ffffff', 0, 0, 0, 0).geometria(), mate, PAPELES)
  confeti.frustumCulled = false
  confeti.visible = false
  zona.add(confeti)
  const papeles = Array.from({ length: PAPELES }, (_, i) => {
    confeti.setColorAt(i, new Color([C.rojo, C.amarillo, C.crema, C.menta][Math.floor(azar(0, 4))]))
    return { x: azar(-2.6, 2.6), brio: azar(0.6, 1.4), fase: azar(0, 6) }
  })
  const o = new Object3D()

  let idioma: Idioma = 'es'
  let tamano = 0
  let celebrado = 0
  return {
    actualizar({ dt, seg }) {
      const { segundos, camino, fiesta, tiro } = torneo
      rotular(marcador(torneo.goles, torneo.tiros, idioma))

      // De un corte, el balón está en su punto o ya ha llegado.
      const u = quieto ? Math.floor(camino) : camino
      if (segundos >= 0) {
        balon.position.set(
          MathUtils.lerp(PUNTO.x, tiro.lado, u),
          PUNTO.y + Math.sin(u * 2.2) * 1.25,
          MathUtils.lerp(PUNTO.z, tiro.para ? -0.6 : -1.35, u),
        )
        if (!quieto && u < 1) balon.rotation.x -= dt * 14
      } else if (quieto) balon.position.copy(PUNTO)
      else balon.position.lerp(PUNTO, 1 - Math.exp(-10 * dt))

      const vuela = segundos > 0.15
      if (quieto) portero.position.x = u ? tiro.vuelo : 0
      else portero.position.x = amortiguar(portero.position.x, vuela ? tiro.vuelo : Math.sin(seg * 1.9) * 0.9, vuela ? 12 : 4, dt)
      portero.rotation.z = -portero.position.x * 0.2

      const meta = fiesta ? 1.15 : 0
      tamano = quieto ? meta : amortiguar(tamano, meta, 7, dt)
      copa.visible = tamano > 0.02
      copa.scale.setScalar(Math.max(0.02, tamano))
      if (!quieto) copa.rotation.y += dt * 1.6

      confeti.visible = fiesta > 0 && !quieto
      if (!confeti.visible) {
        celebrado = 0
        return
      }
      celebrado += dt
      papeles.forEach((p, i) => {
        o.position.set(p.x + Math.sin(celebrado * 3 + p.fase) * 0.3, 5.8 - celebrado * 1.7 * p.brio, 0.4 + Math.cos(p.fase) * 0.9)
        o.rotation.set(celebrado * 5 * p.brio, celebrado * 3, p.fase)
        o.updateMatrix()
        confeti.setMatrixAt(i, o.matrix)
      })
      confeti.instanceMatrix.needsUpdate = true
    },
    idioma(nuevo) {
      idioma = nuevo
    },
  }
}
