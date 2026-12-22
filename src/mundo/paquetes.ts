import {
  CatmullRomCurve3,
  Curve,
  Group,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { MAXIMO_VIAJES, type Aviso, type Estacion, type Viaje } from '../logica/peticiones.ts'
import type { Obra, Zona } from './obra.ts'
import { C, TONOS_GASTO } from './paleta.ts'
import { S2 } from './plano.ts'
import { amortiguar, Taller } from './taller.ts'

export const CINTA = S2 + 0.86
export const Z_CINTA = -3.4
/** Dónde está el archivo de la base de datos. */
export const BASE = new Vector3(39.6, S2, -3.3)

const RUTA = new CatmullRomCurve3(
  (
    [
      [7.3, S2 + 1.6, -3.3],
      [8.3, CINTA + 1.5, Z_CINTA],
      [9.1, CINTA + 0.34, Z_CINTA],
      [12, CINTA + 0.34, Z_CINTA],
      [16, CINTA + 0.34, Z_CINTA],
      [19.6, CINTA + 0.34, Z_CINTA],
      [21.3, S2 + 2.6, -3.7],
      [21.3, S2 + 5.3, -3.7],
      [22.6, S2 + 6, -3.6],
      [30, S2 + 6, -3.5],
      [38.4, S2 + 6, -3.4],
      [BASE.x, S2 + 5.6, BASE.z],
      [BASE.x, S2 + 4.6, BASE.z],
    ] as const
  ).map((p) => new Vector3(...p)),
  false,
  'catmullrom',
  0.25,
)

/** El punto de la ruta, de 0 a 1, más cercano a unas coordenadas. */
function lugar(x: number, y: number) {
  const p = new Vector3()
  let mejor = 0
  let distancia = Infinity
  for (let i = 0; i <= 500; i++) {
    RUTA.getPointAt(i / 500, p)
    const d = Math.hypot(p.x - x, p.y - y)
    if (d < distancia) {
      distancia = d
      mejor = i / 500
    }
  }
  return mejor
}

const ESTACIONES: Record<Estacion, number> = {
  app: 0,
  control: lugar(11.3, CINTA + 0.34),
  express: lugar(19.4, CINTA + 0.34),
  salida: lugar(21.3, S2 + 3.9),
  base: 1,
}
const LARGO_RUTA = RUTA.getLength()

/** Tramo de la ruta que va por dentro del tubo de cristal. */
class TramoDeCristal extends Curve<Vector3> {
  getPoint(t: number, destino = new Vector3()) {
    return RUTA.getPointAt(ESTACIONES.salida + (1 - ESTACIONES.salida) * t, destino)
  }
}

const suave = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)

/** Los paquetes que llevan cada petición de un piso a otro. */
export function crearPaquetes({ escena, materiales: { mate }, peticiones, quieto }: Obra) {
  const cristal = new Mesh(
    new TubeGeometry(new TramoDeCristal(), 120, 0.36, 14),
    new MeshStandardMaterial({ color: C.crema, transparent: true, opacity: 0.26, roughness: 0.15, depthWrite: false }),
  )
  cristal.renderOrder = 5
  escena.add(cristal)
  const aros = new Taller()
  for (const x of [23.6, 26.6, 29.6, 32.6, 35.6]) {
    aros
      .pieza(new TorusGeometry(0.4, 0.07, 8, 24), C.crema, x, S2 + 6, -3.52, { ry: Math.PI / 2 })
      .caja(0.1, 0.6, 0.1, C.crema, x, S2 + 6.6, -3.52)
  }
  aros.malla(mate, escena)

  // Todos existen desde el principio: crearlos en marcha provocaría un tirón.
  const libres = Array.from({ length: MAXIMO_VIAJES }, () => {
    const grupo = new Group()
    const material = new MeshStandardMaterial({ color: C.crema, emissive: C.crema, emissiveIntensity: 0.55, roughness: 0.5 })
    new Taller().caja(0.52, 0.52, 0.52, C.crema, 0, 0, 0, 0.1).malla(material, grupo)
    new Taller().caja(0.54, 0.1, 0.54, C.tinta, 0, 0, 0, 0.02).malla(mate, grupo, false)
    grupo.visible = false
    escena.add(grupo)
    return { grupo, material }
  })
  const enUso = new Map<number, (typeof libres)[number]>()
  const luz = new PointLight('#ffffff', 0, 7, 1.6)
  escena.add(luz)

  const tenir = (viaje: Viaje, color: string) => {
    const p = enUso.get(viaje.id)
    p?.material.color.set(color)
    p?.material.emissive.set(color)
  }

  const zona: Zona = {
    actualizar({ dt }) {
      for (const [id, p] of enUso) {
        if (peticiones.viajes.some((v) => v.id === id)) continue
        p.grupo.visible = false
        libres.push(p)
        enUso.delete(id)
      }
      for (const v of peticiones.viajes) {
        const p = enUso.get(v.id)
        const paso = v.pasos[v.paso]
        if (!p || !paso) continue
        const [a, b] = [ESTACIONES[paso.desde], ESTACIONES[paso.hasta]]
        const u = quieto ? a : a + (b - a) * suave(v.avance)
        RUTA.getPointAt(u, p.grupo.position)
        p.grupo.position.x -= v.cola * 0.68
        if (paso.suceso === 'rechazado' && !quieto) {
          p.grupo.position.x += Math.sin(v.avance * 40) * 0.06 * (1 - v.avance)
        }
        // Dentro del tubo va dando vueltas; sobre la cinta, plano.
        const enTubo = Math.max(0, u - ESTACIONES.salida)
        p.grupo.rotation.z = quieto ? 0 : -enTubo * LARGO_RUTA * 0.45
        p.grupo.visible = !paso.oculto
      }
      const ultimo = peticiones.viajes.at(-1)
      const guia = ultimo && enUso.get(ultimo.id)
      if (guia) {
        luz.position.copy(guia.grupo.position)
        luz.position.z += 0.6
        luz.color.copy(guia.material.color)
      }
      luz.intensity = amortiguar(luz.intensity, guia?.grupo.visible ? 13 : 0, 10, dt)
    },
  }

  return {
    zona,
    avisar({ suceso, viaje }: Aviso) {
      if (suceso === 'sale' || suceso === 'sinSesion') {
        const p = libres.pop()
        if (p) enUso.set(viaje.id, p)
        tenir(viaje, viaje.categoria === null ? '#b9a4c4' : TONOS_GASTO[viaje.categoria])
      }
      if (suceso === 'rechazado') tenir(viaje, C.alerta)
      if (suceso === 'vuelve') tenir(viaje, C.verde)
    },
    /** Dónde está el último paquete, para que la cámara lo siga. */
    guia(): { viaje: Viaje; x: number } | null {
      const viaje = peticiones.viajes.at(-1)
      const p = viaje && enUso.get(viaje.id)
      return viaje && p ? { viaje, x: p.grupo.position.x } : null
    },
  }
}
