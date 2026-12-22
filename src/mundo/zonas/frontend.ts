import { CapsuleGeometry, Color, ExtrudeGeometry, InstancedMesh, MathUtils, MeshStandardMaterial, Object3D, Shape } from 'three'
import { crearLetrero } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { S1 } from '../plano.ts'
import { amortiguar, Taller } from '../taller.ts'

const PARED = -5.45
const MARCO = '#0c5f61'
const VENTANAS = [
  [39.2, 4.1, 3.6, 3.4],
  [31.6, 4.5, 2.6, 2.4],
  [21, 4.3, 3.8, 3.2],
  [10.2, 3.4, 5.6, 5.2],
  [3.9, 4.7, 2.6, 2.2],
] as const
const INTERRUPTORES = [[40.4, 2], [31.3, 2.6], [29.8, 5.7], [22.2, 2.1], [13.7, 5.6], [6.7, 5.4]] as const
/** Por dónde se mueve el cursor. */
const [IZQUIERDA, DERECHA] = [2.6, 38]

/** La pared del piso turquesa: una interfaz a medio montar que reacciona a quien pasa. */
export function crearFrontend({ escena, materiales: { mate }, quieto }: Obra): Zona {
  const fijo = new Taller()
  for (const [x, y, w, h] of VENTANAS) {
    fijo.caja(w, h, 0.12, '#128a84', x, S1 + y, PARED, 0.16)
    fijo.caja(w, 0.42, 0.16, MARCO, x, S1 + y + h / 2 - 0.2, PARED + 0.02, 0.14)
    ;[C.rojo, C.amarillo, C.menta].forEach((color, i) => {
      fijo.tubo(0.085, 0.085, 0.06, color, x - w / 2 + 0.28 + i * 0.27, S1 + y + h / 2 - 0.2, PARED + 0.12, 18, { rx: Math.PI / 2 })
    })
  }
  for (let i = 0; i < 3; i++) fijo.caja(2.4 - i * 0.6, 0.2, 0.08, C.menta, 20.4 - i * 0.3, S1 + 4.9 - i * 0.42, PARED + 0.08)
  ;[C.rojo, C.amarillo, C.back, C.datos, C.crema].forEach((color, i) => {
    fijo.caja(0.4, 0.4, 0.1, color, 2.95 + i * 0.47, S1 + 4.55, PARED + 0.12)
  })
  fijo.malla(mate, escena)
  crearLetrero('Aa', escena, 38.2, S1 + 4, PARED + 0.1, { alto: 1.5, color: C.menta })

  // Los interruptores se encienden cuando pasa el técnico.
  const cuerpos = new InstancedMesh(new CapsuleGeometry(0.27, 0.6, 6, 18), new MeshStandardMaterial({ roughness: 0.7 }), INTERRUPTORES.length)
  const botones = new InstancedMesh(new Taller().bola(0.235, C.crema, 0, 0, 0).geometria(), mate, INTERRUPTORES.length)
  cuerpos.castShadow = cuerpos.receiveShadow = botones.castShadow = botones.receiveShadow = true
  escena.add(cuerpos, botones)
  const o = new Object3D()
  const [apagado, encendido, tono] = [new Color(MARCO), new Color(C.amarillo), new Color()]
  const valores = INTERRUPTORES.map(() => 0)
  const poner = (i: number) => {
    const [x, y] = INTERRUPTORES[i]
    o.position.set(x, S1 + y, PARED + 0.14)
    o.rotation.z = Math.PI / 2
    o.scale.set(1, 1, 0.45)
    o.updateMatrix()
    cuerpos.setMatrixAt(i, o.matrix)
    cuerpos.setColorAt(i, tono.lerpColors(apagado, encendido, valores[i]))
    o.position.set(x - 0.3 + valores[i] * 0.6, S1 + y, PARED + 0.3)
    o.scale.setScalar(1)
    o.updateMatrix()
    botones.setMatrixAt(i, o.matrix)
    cuerpos.instanceMatrix.needsUpdate = botones.instanceMatrix.needsUpdate = true
    cuerpos.instanceColor!.needsUpdate = true
  }
  INTERRUPTORES.forEach((_, i) => poner(i))
  cuerpos.computeBoundingSphere()
  botones.computeBoundingSphere()

  // Un cursor enorme que lo sigue por la pared.
  const flecha = new Shape()
  ;[[0, 0], [0, -1.5], [0.36, -1.16], [0.62, -1.72], [0.88, -1.6], [0.62, -1.06], [1.08, -1.06]].forEach(([x, y], i) => {
    flecha[i ? 'lineTo' : 'moveTo'](x, y)
  })
  const cursor = new Taller()
    .pieza(new ExtrudeGeometry(flecha, { depth: 0.1, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 }), C.crema)
    .malla(mate, escena)
  cursor.position.set(DERECHA, S1 + 5.9, PARED + 0.35)

  return {
    actualizar({ dt, seg, pos }) {
      const aqui = pos.y < -2 && pos.y > S1 - 0.8
      INTERRUPTORES.forEach(([x], i) => {
        const meta = aqui && pos.x < x + 1.2 ? 1 : 0
        if (valores[i] === meta) return
        valores[i] = quieto || Math.abs(meta - valores[i]) < 0.005 ? meta : amortiguar(valores[i], meta, 9, dt)
        poner(i)
      })
      const meta = aqui ? MathUtils.clamp(pos.x - 2.6, IZQUIERDA, DERECHA) : DERECHA
      cursor.position.x = quieto ? meta : amortiguar(cursor.position.x, meta, 1.6, dt)
      if (!quieto) cursor.position.y = S1 + 5.9 + Math.sin(seg * 1.3) * 0.16
    },
  }
}
