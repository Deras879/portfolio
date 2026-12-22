import { Color, MeshStandardMaterial, type Box3, type Object3D, type Scene, type Vector3 } from 'three'
import type { Idioma } from '../idioma.ts'
import type { Inventario } from '../logica/inventario.ts'
import type { Llamada } from '../logica/llamada.ts'
import type { Peticiones } from '../logica/peticiones.ts'
import type { Pomodoro } from '../logica/pomodoro.ts'
import type { Portal } from '../logica/portal.ts'
import type { Torneo } from '../logica/torneo.ts'
import type { Torre } from '../logica/torre.ts'
import type { Accion } from '../paradas.ts'
import { C } from './paleta.ts'
import { ENCUADRES, type ParadaId } from './recorrido.ts'
import { amortiguar, type Materiales } from './taller.ts'

/** Lo que cada fotograma le cuenta a una zona. */
export interface Cuadro {
  dt: number
  /** Segundos desde que arrancó la escena. */
  seg: number
  /** Punto del recorrido, de 0 a 1. */
  t: number
  /** Dónde está el personaje. */
  pos: Vector3
}

export interface Zona {
  actualizar?(c: Cuadro): void
  idioma?(idioma: Idioma): void
}

/** Lo que comparten todas las zonas. Se crea entero en cada montaje. */
export interface Obra {
  escena: Scene
  materiales: Materiales
  luces: Luces
  peticiones: Peticiones
  llamada: Llamada
  portal: Portal
  torre: Torre
  torneo: Torneo
  inventario: Inventario
  pomodoro: Pomodoro
  /** «Reducir movimiento»: nada gira, vibra ni se desplaza solo. */
  quieto: boolean
  pulsables: { parada: ParadaId; accion: Accion; caja: Box3 }[]
}

interface Luz {
  material: MeshStandardMaterial
  color: Color
  fuerza: number
  desde: number
  valor: number
}

const APAGADO = new Color(C.apagado)

/** Ventanas y pilotos que se encienden cuando el cable llega a su parada. */
export class Luces {
  private luces: Luz[] = []

  crear(color: string, parada: ParadaId, fuerza: number): MeshStandardMaterial {
    const material = new MeshStandardMaterial({ color: APAGADO, emissive: color, emissiveIntensity: 0, roughness: 0.7 })
    const desde = ENCUADRES.find((e) => e.id === parada)!.t - 0.035
    this.luces.push({ material, color: new Color(color), fuerza: fuerza * 0.55, desde, valor: 0 })
    return material
  }

  actualizar(t: number, dt: number) {
    for (const l of this.luces) {
      l.valor = amortiguar(l.valor, t > l.desde ? 1 : 0, 5, dt)
      l.material.emissiveIntensity = l.valor * l.fuerza
      l.material.color.lerpColors(APAGADO, l.color, l.valor)
    }
  }
}

/** Libera todo lo que un árbol de objetos guarda en la tarjeta gráfica. */
export function liberar(raiz: Object3D) {
  raiz.traverse((o) => {
    if ('geometry' in o) (o.geometry as { dispose(): void }).dispose()
    if ('isInstancedMesh' in o) (o as unknown as { dispose(): void }).dispose()
    if ('material' in o) {
      const m = o.material as MeshStandardMaterial
      m.map?.dispose()
      m.dispose()
    }
  })
}
