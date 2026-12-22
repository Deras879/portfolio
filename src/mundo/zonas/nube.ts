import { Color, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ROTULOS } from '../../paradas.ts'
import { letreroBilingue } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { CIMA, LX } from '../plano.ts'
import { Taller } from '../taller.ts'

const X = LX - 7.2
type Bulto = readonly [x: number, y: number, z: number, radio: number]

interface Masa {
  bultos: readonly Bulto[]
  /** Eje interior desde el que se busca la superficie. */
  eje: { x: number; largo: number; y: number; z: number }
  /** Cortada a ras de suelo, para caminar por ella. */
  llana: boolean
}

const SUELO: Masa = {
  bultos: [
    [-6.6, -0.75, -1.1, 1.1], [-4.6, -1.05, -0.9, 1.75], [-2, -1.3, -0.8, 2.1], [0.9, -1.4, -0.8, 2.3], [3.6, -1.1, -0.9, 1.85], [5.6, -0.8, -1.1, 1.25],
    [-3.2, -2.1, -1.6, 1.5], [-0.4, -2.7, -1.5, 1.7], [2.6, -2.2, -1.6, 1.55],
  ],
  eje: { x: -0.4, largo: 5.6, y: -1.1, z: -1.2 },
  llana: true,
}
/** Los bultos que asoman por detrás del personaje. */
const RESPALDO: Masa = {
  bultos: [[-5.3, 0.2, -4, 1.35], [-3.2, 0.7, -4.3, 1.8], [-0.7, 0.35, -4.4, 1.5], [1.9, 0.95, -4.3, 2.05], [4.6, 0.25, -4, 1.5]],
  eje: { x: -0.4, largo: 4.6, y: 0.2, z: -4.2 },
  llana: false,
}
/** Cuánto se funde un bulto con el de al lado. */
const FUSION = 0.5

/** Distancia de un punto a la superficie de la nube; negativa por dentro. */
function distancia({ bultos, llana }: Masa, x: number, y: number, z: number) {
  let d = Infinity
  for (const [bx, by, bz, r] of bultos) {
    const e = Math.hypot(x - bx, y - by, z - bz) - r
    if (d === Infinity) d = e
    else {
      const h = Math.max(0, FUSION - Math.abs(d - e)) / FUSION
      d = Math.min(d, e) - (h * h * FUSION) / 4
    }
  }
  return llana ? Math.max(d, y) : d
}

/** Una sola piel sobre todos los bultos, para que no se vean esferas sueltas. */
function crearMasa(masa: Masa) {
  const { eje } = masa
  const geo = new SphereGeometry(1, 144, 84)
  geo.deleteAttribute('uv')
  const pos = geo.getAttribute('position')
  const nor = geo.getAttribute('normal')
  const color = pos.clone()
  const [dir, p, n] = [new Vector3(), new Vector3(), new Vector3()]
  const [claro, calido, tono] = [new Color('#fff8ea'), new Color('#f59a78'), new Color()]
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i)
    // Rayos perpendiculares al eje, que se abren solo en las puntas.
    p.set(eje.x + dir.x * eje.largo, eje.y, eje.z)
    dir.setX(dir.x ** 7).normalize()
    for (let paso = 0; paso < 60; paso++) {
      const d = distancia(masa, p.x, p.y, p.z)
      if (d > -0.004) break
      p.addScaledVector(dir, Math.max(0.01, -d * 0.8))
    }
    const e = 0.06
    n.set(
      distancia(masa, p.x + e, p.y, p.z) - distancia(masa, p.x - e, p.y, p.z),
      distancia(masa, p.x, p.y + e, p.z) - distancia(masa, p.x, p.y - e, p.z),
      distancia(masa, p.x, p.y, p.z + e) - distancia(masa, p.x, p.y, p.z - e),
    ).normalize()
    pos.setXYZ(i, p.x, p.y, p.z)
    nor.setXYZ(i, n.x, n.y, n.z)
    // Abajo recoge el naranja del atardecer.
    tono.lerpColors(calido, claro, Math.min(1, Math.max(0, (p.y + 3.8) / 3.6)))
    color.setXYZ(i, tono.r, tono.g, tono.b)
  }
  geo.setAttribute('color', color)
  return geo
}

/** La nube, al final del ascensor, con la invitación a hablar. */
export function crearNube({ escena, materiales: { mate } }: Obra): Zona {
  const pieles = [crearMasa(SUELO), crearMasa(RESPALDO)]
  const nube = new Mesh(
    mergeGeometries(pieles),
    new MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#ff9a5a', emissiveIntensity: 0.12 }),
  )
  pieles.forEach((p) => p.dispose())
  nube.receiveShadow = true
  nube.position.set(X, CIMA, 0)
  escena.add(nube)

  // La pasarela entre el ascensor y la nube, y el cartel.
  const cartel = new Taller().caja(2.6, 0.12, 1.5, C.crema, LX - 2, CIMA - 0.06, -1.3, 0.05)
  for (const x of [-3.7, 3.7]) cartel.tubo(0.09, 0.09, 5, C.amarillo, X + x, CIMA + 2, -3.4, 10)
  cartel.caja(10.4, 2.1, 0.25, C.tinta, X, CIMA + 4.55, -3.2, 0.12).malla(mate, escena)
  const texto = { es: ROTULOS.hablamos.es.toUpperCase(), en: ROTULOS.hablamos.en.toUpperCase() }
  const idioma = letreroBilingue(texto, escena, X, CIMA + 4.57, -2.85, {
    alto: 1.15,
    color: C.crema,
    canto: C.rojo,
    capas: 6,
    fondo: 0.18,
  })
  return { idioma }
}
