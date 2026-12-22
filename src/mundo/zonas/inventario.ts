import { Box3, Color, Group, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, Vector3 } from 'three'
import type { Idioma } from '../../idioma.ts'
import { CUPO } from '../../logica/inventario.ts'
import { ROTULOS } from '../../paradas.ts'
import { crearRotulo } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { S1 } from '../plano.ts'
import { amortiguar, lienzo2D, Taller } from '../taller.ts'

const X = 10
const REPOSO = new Vector3(2.62, 1.8, 0.7)
const hueco = (i: number) => ({ x: -1.5 + (i % 5) * 0.75, y: 0.42 + Math.floor(i / 5) * 1.12 })

/** El estante: el móvil lee el código de cada caja y la cuenta cambia. */
export function crearZonaInventario({ escena, materiales: { mate, plano }, inventario, pulsables, quieto }: Obra): Zona {
  const zona = new Group()
  zona.position.set(X, S1, -3.9)
  escena.add(zona)
  pulsables.push({ parada: 'inventario', accion: 'meter', caja: new Box3(new Vector3(X - 2.2, S1, -4.5), new Vector3(X + 3, S1 + 5.2, -3)) })

  const estante = new Taller()
  for (const x of [-2, 2]) for (const z of [-0.45, 0.45]) estante.caja(0.12, 4, 0.12, C.amarillo, x, 2, z, 0.03)
  for (let i = 0; i < 4; i++) estante.caja(4.1, 0.12, 1.1, '#0c5f61', 0, 0.12 + i * 1.12, 0, 0.03)
  estante.caja(2.8, 0.8, 0.12, C.tinta, 0, 4.75, 0, 0.1).malla(mate, zona)
  const rotular = crearRotulo(2.6, 0.62, zona, 0, 4.75, 0.08)

  const { g, textura } = lienzo2D(128, 64)
  g.fillStyle = C.crema
  g.fillRect(0, 0, 128, 64)
  g.fillStyle = C.tinta
  for (let x = 10; x < 116; ) {
    const w = 2 + ((x * 7) % 5)
    g.fillRect(x, 8, w, 48)
    x += w + 3 + (x % 3)
  }
  const cajas = new InstancedMesh(new Taller().caja(0.62, 0.62, 0.62, '#ffffff', 0, 0.02, 0, 0.05).geometria(), mate, CUPO)
  const codigos = new InstancedMesh(new PlaneGeometry(0.42, 0.21).translate(0, 0, 0.32), new MeshBasicMaterial({ map: textura }), CUPO)
  cajas.castShadow = cajas.receiveShadow = true
  zona.add(cajas, codigos)
  const o = new Object3D()
  const colocar = (i: number, tamano: number) => {
    const { x, y } = hueco(i)
    o.position.set(x, y + 0.1, 0.1)
    o.scale.setScalar(tamano)
    o.updateMatrix()
    cajas.setMatrixAt(i, o.matrix)
    codigos.setMatrixAt(i, o.matrix)
    cajas.instanceMatrix.needsUpdate = codigos.instanceMatrix.needsUpdate = true
  }
  // El contorno se calcula con el estante lleno; después se vacían los huecos.
  for (let i = 0; i < CUPO; i++) {
    colocar(i, 1)
    cajas.setColorAt(i, new Color([C.ambar, '#e87a5d', '#6f93ff'][(i * 2) % 3]))
  }
  cajas.computeBoundingSphere()
  codigos.computeBoundingSphere()
  const tamanos: number[] = Array.from({ length: CUPO }, (_, i) => (i < inventario.existencias ? 1 : 0))
  tamanos.forEach((tamano, i) => colocar(i, tamano))

  const movil = new Group()
  new Taller().caja(0.62, 1.15, 0.12, C.tinta, 0, 0, 0, 0.1).malla(mate, movil)
  new Taller().pieza(new PlaneGeometry(0.5, 0.95), C.menta, 0, 0, 0.07).malla(plano, movil, false)
  movil.position.copy(REPOSO)
  zona.add(movil)
  const rayo = new Taller().pieza(new PlaneGeometry(0.66, 0.05), '#ff3b2e').malla(plano, zona, false)
  rayo.visible = false

  const destino = new Vector3()
  let idioma: Idioma = 'es'
  return {
    actualizar({ dt, seg }) {
      const { segundos: s, lectura, existencias } = inventario
      rotular(`${ROTULOS.existencias[idioma]} ${existencias}`)

      const lee = s >= 0
      const { x, y } = hueco(lectura.hueco)
      if (lee) destino.set(x + 0.55, y - 0.1, 1.3)
      else destino.copy(REPOSO).setY(REPOSO.y + (quieto ? 0 : Math.sin(seg * 2) * 0.05))
      if (quieto) movil.position.copy(destino)
      else movil.position.lerp(destino, 1 - Math.exp(-(lee ? 9 : 5) * dt))
      rayo.visible = lee && s > 0.35 && s < 1.05
      rayo.position.set(x, y + 0.1 + (quieto ? 0 : Math.sin(s * 18) * 0.24), 0.48)

      // La que entra aparece al empezar a leerla; la que sale, desaparece ya leída.
      const llenas = lee && lectura.cambio > 0 ? Math.max(existencias, lectura.hueco + 1) : existencias
      tamanos.forEach((tamano, i) => {
        const meta = i < llenas ? 1 : 0
        if (tamano === meta) return
        tamanos[i] = quieto || Math.abs(meta - tamano) < 0.01 ? meta : amortiguar(tamano, meta, 13, dt)
        colocar(i, tamanos[i])
      })
    },
    idioma(nuevo) {
      idioma = nuevo
    },
  }
}
