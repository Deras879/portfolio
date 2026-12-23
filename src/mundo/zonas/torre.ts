import { Box3, Color, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three'
import { crearLetrero } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { S1, VENTANA } from '../plano.ts'
import { ENCUADRES } from '../recorrido.ts'
import { amortiguar, crearAzar, lienzo2D, Taller } from '../taller.ts'

const { x: X } = VENTANA
const Z = -3.7
const PISOS = 10
const ALTO = 0.5
/** Con este giro, la ventana del 602 mira a quien llega. */
const DE_FRENTE = 0.12

/** La Torre Vigía desde fuera. El 602 se queda encendido si se reserva. */
export function crearTorreVigia({ escena, materiales: { mate }, luces, torre, pulsables, quieto }: Obra): Zona {
  const base = new Taller().tubo(2, 2.15, 0.5, C.crema, X, S1 + 0.25, Z, 48).tubo(1.8, 1.8, 0.12, C.cesped, X, S1 + 0.54, Z, 48)
  for (const [x, z, r] of [[1.45, 0.8, 0.28], [-1.45, 0.6, 0.32], [1.05, 1.25, 0.2]]) base.bola(r, C.arbusto, X + x, S1 + 0.62 + r * 0.6, Z + z)
  base.caja(1, 0.62, 0.1, C.amarillo, X + 2.38, S1 + 3.92, Z + 1.42, 0.1).malla(mate, escena)
  const numero = crearLetrero('602', escena, X + 2.38, S1 + 3.9, Z + 1.5, { alto: 0.42, color: C.tinta })
  numero.grupo.position.x -= numero.ancho / 2

  const edificio = new Group()
  edificio.position.set(X, S1 + 0.6, Z)
  escena.add(edificio)
  const azar = crearAzar(11)
  const plantas = new Taller()
  const cristales = [new Taller(), new Taller()]
  for (let p = 0; p < PISOS; p++) {
    plantas.caja(2.7, 0.1, 2.7, '#e9f2ee', 0, p * ALTO, 0, 0.03).caja(2.1, 0.4, 2.1, '#24465a', 0, p * ALTO + 0.25, 0, 0.02)
    for (let cara = 0; cara < 4; cara++) {
      for (let v = 0; v < 3; v++) {
        const es602 = p === 5 && cara === 0 && v === 1
        if (es602 || azar() < 0.34) continue
        const cristal = cristales[azar() > 0.5 ? 1 : 0]
        cristal.dentro(0, 0, 0, () => cristal.caja(0.52, 0.3, 0.03, C.luz, (v - 1) * 0.65, p * ALTO + 0.26, 1.06, 0), {
          ry: (cara * Math.PI) / 2,
        })
      }
    }
  }
  plantas
    .caja(2.7, 0.1, 2.7, '#e9f2ee', 0, PISOS * ALTO, 0, 0.03)
    .caja(1.3, 0.34, 1.3, '#24465a', 0, PISOS * ALTO + 0.2, 0, 0.03)
    .caja(0.62, 0.42, 0.06, C.tinta, 0, 0.22, 1.09, 0.02)
    .malla(mate, edificio)
  cristales[0].malla(luces.crear(C.luz, 'torre', 1.5), edificio, false)
  cristales[1].malla(luces.crear('#ffb45c', 'torre', 1.4), edificio, false)

  const luz = new MeshStandardMaterial({ color: '#ffb45c', emissive: '#ffb45c', emissiveIntensity: 0.5, roughness: 0.6 })
  new Taller().caja(0.52, 0.3, 0.03, C.luz, 0, 5 * ALTO + 0.26, 1.06, 0).malla(luz, edificio, false)
  const { g, textura } = lienzo2D(128, 128)
  const brillo = g.createRadialGradient(64, 64, 4, 64, 64, 63)
  brillo.addColorStop(0, 'rgba(255,250,215,1)')
  brillo.addColorStop(0.3, 'rgba(255,214,90,.75)')
  brillo.addColorStop(1, 'rgba(255,190,60,0)')
  g.fillStyle = brillo
  g.fillRect(0, 0, 128, 128)
  const halo = new Mesh(new PlaneGeometry(2.6, 2.2), new MeshBasicMaterial({ map: textura, transparent: true, depthWrite: false }))
  halo.position.set(0, 5 * ALTO + 0.26, 1.5)
  halo.visible = false
  edificio.add(halo)

  pulsables.push({ parada: 'torre', accion: 'entrar', caja: new Box3(new Vector3(X - 1.9, S1, Z - 1.4), new Vector3(X + 2.9, S1 + 6.1, Z + 1.6)) })

  const parada = ENCUADRES.find((e) => e.id === 'torre')!
  const ENCENDIDA = new Color('#fff6d0')
  let vuelta = quieto ? DE_FRENTE : -2
  return {
    actualizar({ dt, seg, t }) {
      // Gira sola hasta que alguien llega: entonces enseña la fachada del 602.
      if (Math.abs(t - parada.t) < parada.alcance * 0.6 || torre.visita.fase !== 'fuera') {
        vuelta = MathUtils.euclideanModulo(vuelta - DE_FRENTE + Math.PI, Math.PI * 2) - Math.PI + DE_FRENTE
        vuelta = quieto ? DE_FRENTE : amortiguar(vuelta, DE_FRENTE, 4, dt)
      } else if (!quieto) vuelta += dt * 0.35
      edificio.rotation.y = vuelta
      const { reservada } = torre.visita
      halo.visible = reservada
      if (!reservada) return
      luz.color.copy(ENCENDIDA)
      luz.emissiveIntensity = 2.6 + (quieto ? 0 : Math.sin(seg * 4) * 0.5)
      halo.scale.setScalar(quieto ? 1.1 : 1.1 + Math.sin(seg * 3) * 0.18)
    },
  }
}
