import {
  Color,
  ConeGeometry,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Scene,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Visita } from '../../logica/torre.ts'
import type { Plano } from '../camara.ts'
import { liberar } from '../obra.ts'
import { C } from '../paleta.ts'
import type { Desvio } from '../personaje.ts'
import { amortiguar, crearAzar, lienzo2D, Taller, type Materiales } from '../taller.ts'

const [ANCHO, ALTO, FONDO] = [27, 4.5, 6]
const CEMENTO = '#cbb9a4'
const NOGAL = '#6b4028'
const NEGRO = '#241a24'
const CUERO = '#d9642a'
const PIEDRA = '#4a4650'
const SALVIA = '#5a6b6b'
const AZUL = '#26406b'
const ALFOMBRA = '#8d7b6a'

/** `centro` y `parado`: qué se mira y dónde espera el técnico. En vertical cabe menos y todo se junta. */
const PUESTOS = [
  { centro: 4.9, parado: 8.7, cerca: 4.3, paradoCerca: 6.4 },
  { centro: 13.5, parado: 11.2, cerca: 13.7, paradoCerca: 11.6 },
  { centro: 22.6, parado: 20.1, cerca: 22.6, paradoCerca: 20.4 },
]
const ENTRADA = 3
const VENTANALES = [[0.4, 4.6], [18.6, 21.6]] as const
const VELOCIDAD = 5.5

/**
 * El loft 602, con sus propias luces y su propia escena: mientras se está fuera no se recorre ni se dibuja.
 * Lleva las mismas clases de luz que el mundo de fuera para que los materiales compartidos no se recompilen.
 */
export function crearLoft({ mate }: Materiales, quieto: boolean) {
  const escena = new Scene()
  escena.background = new Color(C.tinta)
  const cielo = new HemisphereLight('#ffe2cf', '#8b3fb0', 1.75)
  const sol = new DirectionalLight('#fff0d8', 2.3)
  sol.castShadow = true
  sol.shadow.mapSize.set(2048, 1024)
  Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 8, bottom: -8, near: 1, far: 70 })
  sol.shadow.bias = -0.0006
  sol.shadow.normalBias = 0.04
  // La lámpara va delante del técnico: detrás, de noche solo se le vería la silueta.
  const lampara = new PointLight('#ffb35c', 0, 16, 1.2)
  const lumbre = new PointLight('#ff8a2b', 0, 9, 1.4)
  lumbre.position.set(2.6, 1.5, -2.4)
  escena.add(cielo, sol, sol.target, lampara, lumbre)

  const casa = new Taller()
  const caja = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, radio = 0.05) =>
    casa.caja(w, h, d, color, x, y, z, radio)
  const tubo = (r1: number, r2: number, h: number, color: string, x: number, y: number, z: number, lados = 24) =>
    casa.tubo(r1, r2, h, color, x, y, z, lados)

  // Suelo, paredes y ventanales.
  caja(ANCHO, 0.3, FONDO, '#8a5a38', ANCHO / 2, -0.15, -FONDO / 2, 0)
  for (let i = 0; i < 8; i++) caja(ANCHO, 0.012, 0.03, NOGAL, ANCHO / 2, 0.005, -0.5 - i * 0.7, 0)
  for (const x of [-0.15, ANCHO + 0.15]) caja(0.3, ALTO + 0.3, FONDO, CEMENTO, x, ALTO / 2 - 0.15, -FONDO / 2, 0)
  let desde = 0
  for (const [a, b] of [...VENTANALES, [ANCHO, ANCHO]]) {
    caja(a - desde, ALTO, 0.3, CEMENTO, (desde + a) / 2, ALTO / 2, -FONDO, 0)
    desde = b
    if (a === b) continue
    caja(b - a, 0.35, 0.3, CEMENTO, (a + b) / 2, 0.17, -FONDO, 0).caja(b - a, 0.4, 0.3, CEMENTO, (a + b) / 2, ALTO - 0.2, -FONDO, 0)
    for (let i = 0; i <= 2; i++) caja(0.09, ALTO, 0.14, NEGRO, a + ((b - a) * i) / 2, ALTO / 2, -FONDO, 0)
  }

  // Salón: sofá de cuero, mesa redonda, chimenea colgante y cuadro.
  caja(5.4, 0.05, 3.2, ALFOMBRA, 5.4, 0.04, -3.3, 0.02)
  caja(3.7, 0.55, 1.25, CUERO, 6.6, 0.55, -4.5, 0.18).caja(3.7, 0.95, 0.42, CUERO, 6.6, 1.05, -5.05, 0.18)
  for (const x of [4.85, 8.35]) caja(0.42, 0.85, 1.25, CUERO, x, 0.72, -4.5, 0.16)
  caja(0.72, 0.6, 0.22, C.crema, 5.5, 1.15, -4.65, 0.12).caja(0.72, 0.6, 0.22, SALVIA, 7.7, 1.15, -4.65, 0.12)
  tubo(1, 1, 0.12, NEGRO, 5.6, 0.72, -2.75, 40).tubo(0.28, 0.4, 0.66, NEGRO, 5.6, 0.33, -2.75)
  tubo(0.12, 0.1, 0.22, C.crema, 5.9, 0.9, -2.7).caja(0.5, 0.08, 0.36, C.rojo, 5.25, 0.82, -2.8, 0.02)
  tubo(0.13, 0.13, 2.4, NEGRO, 2.6, 3.4, -3.3).tubo(0.95, 0.5, 0.26, NEGRO, 2.6, 0.85, -3.3, 36)
  casa.pieza(new ConeGeometry(0.95, 0.85, 36), NEGRO, 2.6, 1.95, -3.3)
  caja(2, 1.15, 0.08, NEGRO, 7, 3, -5.82, 0.02).caja(1.84, 1, 0.09, C.crema, 7, 3, -5.8, 0.01)
  ;[NEGRO, '#9a8b7c', CUERO, AZUL].forEach((color, i) => caja(0.95 - (i % 2) * 0.2, 0.12, 0.04, color, 7.1 - i * 0.12, 3.33 - i * 0.22, -5.74, 0))

  // Las dos bibliotecas separan los ambientes.
  const azar = crearAzar(31)
  const lomos = [C.crema, CUERO, C.rojo, SALVIA, '#c79a5a', AZUL]
  for (const x of [9.6, 17.3]) {
    casa.dentro(x, 0, -5.5, () => {
      caja(1.9, 3.9, 0.12, NEGRO, 0, 1.95, -0.2, 0)
      for (let i = 0; i < 6; i++) caja(1.9, 0.07, 0.5, NEGRO, 0, 0.05 + i * 0.76, 0, 0)
      for (const s of [-0.95, 0.95]) caja(0.07, 3.9, 0.5, NEGRO, s, 1.95, 0, 0)
      for (let i = 0; i < 5; i++) {
        for (let q = -0.84; q < 0.8; ) {
          const [w, h] = [azar(0.07, 0.15), azar(0.38, 0.58)]
          if (azar() > 0.16) caja(w - 0.012, h, 0.3, lomos[Math.floor(azar(0, 6))], q + w / 2, 0.09 + i * 0.76 + h / 2, 0.02, 0)
          q += w
        }
      }
    })
  }

  // Cocina: frente de piedra, barra larga y tres taburetes.
  caja(4.4, 1, 0.95, NEGRO, 13.8, 0.5, -5.3, 0.03).caja(4.5, 0.09, 1.02, PIEDRA, 13.8, 1.04, -5.28, 0.02)
  caja(4.4, 0.95, 0.4, NOGAL, 13.8, 3.35, -5.62, 0.03).caja(4.4, 1, 0.05, PIEDRA, 13.8, 1.95, -5.82, 0)
  caja(3.7, 1, 1.05, '#33303a', 14.1, 0.5, -2.9, 0.04).caja(4.1, 0.13, 1.25, '#e8dfd4', 14.1, 1.06, -2.9, 0.03)
  for (const x of [13, 14.1, 15.2]) tubo(0.27, 0.27, 0.12, CUERO, x, 0.82, -1.75).tubo(0.04, 0.04, 0.8, NEGRO, x, 0.4, -1.75, 8).tubo(0.24, 0.24, 0.04, NEGRO, x, 0.03, -1.75)
  tubo(0.3, 0.2, 0.2, C.crema, 14.9, 1.22, -2.9)
  for (const [x, z, color] of [[14.8, -2.9, C.rojo], [15, -2.85, '#7fce7a'], [14.92, -3.02, C.amarillo]] as const) casa.bola(0.12, color, x, 1.38, z)
  tubo(0.17, 0.2, 0.34, C.rojo, 12.5, 1.26, -5.2).tubo(0.1, 0.08, 0.2, C.crema, 13.3, 1.22, -2.7)

  // Dormitorio: la cama, dos mesitas y una planta.
  caja(0.3, 3.4, 2.2, CEMENTO, 18.4, 1.7, -4.9, 0.02)
  caja(3.4, 0.42, 3.5, NOGAL, 23.6, 0.26, -4.1).caja(3.2, 0.42, 3.3, C.crema, 23.6, 0.62, -4.1, 0.16)
  caja(3.26, 0.2, 2.1, CUERO, 23.6, 0.82, -3.5, 0.1).caja(3.6, 1.7, 0.2, NOGAL, 23.6, 1.1, -5.75)
  for (const x of [22.9, 24.3]) caja(1.15, 0.36, 0.65, '#fffaf0', x, 0.98, -5.2, 0.15)
  for (const x of [21.4, 25.8]) caja(0.75, 0.62, 0.65, NOGAL, x, 0.31, -5.4, 0.04).tubo(0.05, 0.13, 0.4, NEGRO, x, 0.82, -5.4)
  caja(3, 0.05, 2, ALFOMBRA, 22.6, 0.04, -1.4, 0.02)
  tubo(0.3, 0.22, 0.5, C.crema, 26.2, 0.25, -2.6)
  for (let i = 0; i < 6; i++) {
    casa.bola(0.32, C.cesped, 26.2 + Math.cos(i * 1.05) * 0.26, 0.95 + (i % 3) * 0.24, -2.6 + Math.sin(i * 1.05) * 0.26, { sx: 0.5, sy: 1.3, sz: 0.5 })
  }

  // Lo que se enciende de noche.
  const pantallas = new Taller()
  for (const x of [12.9, 14.1, 15.3]) {
    tubo(0.02, 0.02, 1.3, NEGRO, x, 3.85, -2.9, 6)
    pantallas.bola(0.19, '#fff0c8', x, 3.1, -2.9)
  }
  for (const x of [21.4, 25.8]) pantallas.tubo(0.2, 0.3, 0.36, '#fff0c8', x, 1.18, -5.4)
  casa.malla(mate, escena)
  const bombillas = new MeshStandardMaterial({ vertexColors: true, emissive: '#ffcf7a', emissiveIntensity: 0.4 })
  pantallas.malla(bombillas, escena, false)
  // El techo no da sombra: el sol entra por delante, como en una casa de muñecas.
  const yeso = new MeshStandardMaterial({ vertexColors: true, emissive: '#b08a68', emissiveIntensity: 0.6, roughness: 1 })
  new Taller().caja(ANCHO + 0.6, 0.3, FONDO + 0.3, '#a88c74', ANCHO / 2, ALTO + 0.15, -FONDO / 2 - 0.15, 0).malla(yeso, escena, false)

  // La ciudad al otro lado de los ventanales, de día y de noche. Más alta asomaría sobre el techo.
  const vista = (z: number) => mergeGeometries(VENTANALES.map(([a, b]) => new PlaneGeometry(12, 5.4).translate((a + b) / 2, 1.9, z)))
  const dia = new Mesh(vista(-9), new MeshBasicMaterial({ map: pintarCiudad(false) }))
  const noche = new Mesh(vista(-8.98), new MeshBasicMaterial({ map: pintarCiudad(true), transparent: true, opacity: 0 }))
  escena.add(dia, noche)

  const llamas = new InstancedMesh(new ConeGeometry(0.15, 0.55, 12), new MeshBasicMaterial(), 4)
  const o = new Object3D()
  const avivar = (seg: number) => {
    for (let i = 0; i < 4; i++) {
      o.position.set(2.6 + (i - 1.5) * 0.22, 1.2, -3.2 + (i % 2) * 0.14)
      o.scale.y = quieto ? 0.8 + (i % 2) * 0.2 : 0.8 + Math.sin(seg * 9 + i * 2) * 0.25
      o.updateMatrix()
      llamas.setMatrixAt(i, o.matrix)
    }
    llamas.instanceMatrix.needsUpdate = true
  }
  for (let i = 0; i < 4; i++) llamas.setColorAt(i, new Color(i % 2 ? '#ffcf5c' : '#ff8a2b'))
  avivar(0)
  llamas.computeBoundingSphere()
  escena.add(llamas)

  let oscuro = 0
  let mira = ENTRADA
  const tecnico: Desvio = { x: ENTRADA, y: 0, z: -1.15, giro: 0.35, ritmo: 0 }
  const plano: Plano = { x: 0, y: 1.95, ancho: 0, alto: 5.3 }

  return {
    escena,
    /** Dónde está el técnico y cómo se encuadra. Se actualizan en su sitio. */
    tecnico: tecnico as Readonly<Desvio>,
    plano: plano as Readonly<Plano>,
    /** Cada visita empieza en la entrada y de día. */
    abrir() {
      tecnico.x = mira = ENTRADA
      oscuro = 0
    },
    actualizar(visita: Visita, dt: number, seg: number, vertical: boolean) {
      const p = PUESTOS[visita.sala]
      const falta = (vertical ? p.paradoCerca : p.parado) - tecnico.x
      const paso = MathUtils.clamp(falta * 3, -VELOCIDAD, VELOCIDAD)
      tecnico.x += quieto ? falta : paso * dt
      tecnico.ritmo = quieto ? 0 : Math.min(1, Math.abs(paso) / 3)
      tecnico.giro = !quieto && Math.abs(paso) > 0.4 ? Math.sign(paso) * 1.15 : 0.35

      mira = quieto ? p.cerca : amortiguar(mira, p.cerca, 5, dt)
      plano.x = vertical ? mira : MathUtils.lerp(p.centro, tecnico.x, 0.2)
      plano.ancho = vertical ? 5.6 : 10.4

      const meta = visita.noche ? 1 : 0
      oscuro = quieto ? meta : amortiguar(oscuro, meta, 5, dt)
      noche.material.opacity = oscuro
      noche.visible = oscuro > 0.01
      bombillas.emissiveIntensity = 0.4 + oscuro * 1.7
      yeso.emissiveIntensity = 0.6 - oscuro * 0.45
      sol.intensity = 2.3 * (1 - oscuro * 0.92)
      cielo.intensity = 1.75 * (1 - oscuro * 0.62)
      lampara.intensity = 2 + oscuro * 26
      lampara.position.set(plano.x, 3.4, 0.6)
      lumbre.intensity = 3 + oscuro * 14 + (quieto ? 0 : Math.sin(seg * 9) * (0.5 + oscuro * 2))
      if (!quieto) avivar(seg)

      sol.position.set(plano.x - 14, 18, 34)
      sol.target.position.set(plano.x, 1, -2)
    },
    desmontar() {
      sol.dispose()
      liberar(escena)
    },
  }
}

export type Loft = ReturnType<typeof crearLoft>

function pintarCiudad(noche: boolean) {
  const { g, textura } = lienzo2D(1024, 512)
  const cielo = g.createLinearGradient(0, 0, 0, 512)
  ;(noche ? ['#0b1230', '#26356e'] : ['#63b7e8', '#ffe3b5']).forEach((color, i) => cielo.addColorStop(i, color))
  g.fillStyle = cielo
  g.fillRect(0, 0, 1024, 512)
  const azar = crearAzar(11)
  const filas = noche ? ([['#1c2a5a', 210], ['#101a3d', 290]] as const) : ([['#8fb8cf', 210], ['#5f8fae', 290]] as const)
  for (const [tono, base] of filas) {
    for (let x = -20; x < 1024; ) {
      const w = 46 + azar(0, 60)
      const y = base - azar(0, 130)
      // El sorteo es el mismo de día y de noche: son los mismos edificios.
      const luces: [number, number][] = []
      for (let i = 8; i < w - 10; i += 15) for (let j = y + 12; j < 500; j += 20) if (azar() > 0.62) luces.push([x + i, j])
      g.fillStyle = tono
      g.fillRect(x, y, w, 512)
      g.fillStyle = '#ffce73'
      if (noche) for (const [i, j] of luces) g.fillRect(i, j, 7, 9)
      x += w + 5
    }
  }
  return textura
}
