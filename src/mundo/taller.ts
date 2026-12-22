import {
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Giro y escala de una pieza. */
export interface Pose {
  rx?: number
  ry?: number
  rz?: number
  sx?: number
  sy?: number
  sz?: number
}

export function crearMateriales() {
  return {
    /** Mate y con el color en cada vértice: sirve para casi todo el mundo. */
    mate: new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    /** Sin sombras propias, para siluetas y pantallas. */
    plano: new MeshBasicMaterial({ vertexColors: true }),
  }
}

export type Materiales = ReturnType<typeof crearMateriales>

/**
 * Banco de trabajo: se le van añadiendo piezas de colores y al final salen
 * soldadas en una sola malla, que la tarjeta gráfica dibuja de una vez.
 */
export class Taller {
  private geometrias: BufferGeometry[] = []
  private base = new Matrix4()

  /** Añade piezas colocadas respecto a un punto. */
  dentro(x: number, y: number, z: number, montar: () => void, pose: Pose = {}): this {
    const antes = this.base.clone()
    this.base.multiply(matriz(x, y, z, pose))
    montar()
    this.base.copy(antes)
    return this
  }

  pieza(geo: BufferGeometry, color: string, x = 0, y = 0, z = 0, pose: Pose = {}): this {
    const m = this.base.clone().multiply(matriz(x, y, z, pose))
    const total = geo.getAttribute('position').count
    const tono = new Color(color)
    const colores = new Float32Array(total * 3)
    for (let i = 0; i < total; i++) tono.toArray(colores, i * 3)
    geo.setAttribute('color', new BufferAttribute(colores, 3))
    geo.deleteAttribute('uv')
    if (!geo.index) geo.setIndex(Array.from({ length: total }, (_, i) => i))
    geo.applyMatrix4(m)
    // Un reflejo deja los triángulos del revés.
    if (m.determinant() < 0) {
      const indice = geo.index!
      for (let i = 0; i < indice.count; i += 3) {
        const a = indice.getX(i)
        indice.setX(i, indice.getX(i + 2))
        indice.setX(i + 2, a)
      }
    }
    this.geometrias.push(geo)
    return this
  }

  caja(w: number, h: number, d: number, color: string, x: number, y: number, z: number, radio = 0.08, pose?: Pose): this {
    const geo = radio
      ? new RoundedBoxGeometry(w, h, d, radio > 0.12 ? 3 : 2, Math.min(radio, w / 2.1, h / 2.1, d / 2.1))
      : new BoxGeometry(w, h, d)
    return this.pieza(geo, color, x, y, z, pose)
  }

  tubo(r1: number, r2: number, h: number, color: string, x: number, y: number, z: number, lados = 24, pose?: Pose): this {
    return this.pieza(new CylinderGeometry(r1, r2, h, lados), color, x, y, z, pose)
  }

  bola(r: number, color: string, x: number, y: number, z: number, pose?: Pose): this {
    const lados = r > 0.3 ? 28 : 14
    return this.pieza(new SphereGeometry(r, lados, Math.round(lados * 0.65)), color, x, y, z, pose)
  }

  capsula(r: number, l: number, color: string, x: number, y: number, z: number): this {
    return this.pieza(new CapsuleGeometry(r, l, 5, 14), color, x, y, z)
  }

  geometria(): BufferGeometry {
    const unida = mergeGeometries(this.geometrias)
    this.geometrias.forEach((g) => g.dispose())
    this.geometrias = []
    return unida
  }

  malla(material: Material, padre: Object3D, sombra = true): Mesh {
    const m = new Mesh(this.geometria(), material)
    m.castShadow = m.receiveShadow = sombra
    padre.add(m)
    return m
  }
}

function matriz(x: number, y: number, z: number, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 }: Pose) {
  return new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(rx, ry, rz)),
    new Vector3(sx, sy, sz),
  )
}

/** Números al azar que salen siempre iguales: el mundo no cambia entre visitas. */
export function crearAzar(semilla: number) {
  return (a = 0, b = 1) => {
    semilla = (semilla * 16807) % 2147483647
    return a + ((b - a) * semilla) / 2147483647
  }
}

export type Azar = ReturnType<typeof crearAzar>

/** Acerca un valor a su meta igual de rápido con cualquier ritmo de fotogramas. */
export const amortiguar = (a: number, b: number, rapidez: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-rapidez * dt))

export function lienzo2D(ancho: number, alto: number) {
  const lienzo = document.createElement('canvas')
  lienzo.width = ancho
  lienzo.height = alto
  const g = lienzo.getContext('2d')!
  const textura = new CanvasTexture(lienzo)
  textura.colorSpace = SRGBColorSpace
  textura.anisotropy = 8
  return { g, textura }
}

/** Una pantalla plana en la que se puede volver a pintar. */
export function crearPantalla(w: number, h: number, pixeles: number, padre: Object3D, x: number, y: number, z: number) {
  const { g, textura } = lienzo2D(Math.round(w * pixeles), Math.round(h * pixeles))
  const malla = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: textura }))
  malla.position.set(x, y, z)
  padre.add(malla)
  return { g, textura, ancho: g.canvas.width, alto: g.canvas.height }
}
