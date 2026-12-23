import { Box3, ConeGeometry, Group, Vector3 } from 'three'
import { crearRotulo } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { S1 } from '../plano.ts'
import { Taller } from '../taller.ts'

const X = 4.4
const Z = -3.4
const dos = (n: number) => String(n).padStart(2, '0')

/** Un tomate que cuenta de verdad y baila al sonar. */
export function crearZonaPomodoro({ escena, materiales: { mate }, pomodoro, pulsables, quieto }: Obra): Zona {
  const tomate = new Group()
  tomate.position.set(X, S1, Z)
  escena.add(tomate)
  pulsables.push({ parada: 'pomodoro', accion: 'terminar', caja: new Box3(new Vector3(X - 1.4, S1, Z - 1.4), new Vector3(X + 1.4, S1 + 2.9, Z + 1.5)) })

  const cuerpo = new Taller().bola(1.4, C.rojo, 0, 1.28, 0, { sy: 0.86 })
  for (let i = 0; i < 6; i++) {
    const [c, s] = [Math.cos(i * 1.047), Math.sin(i * 1.047)]
    cuerpo.pieza(new ConeGeometry(0.24, 1, 8), C.cesped, c * 0.38, 2.46, s * 0.38, { rx: s * 1.35, rz: -c * 1.35 })
  }
  cuerpo.tubo(0.08, 0.12, 0.5, C.arbusto, 0, 2.7, 0).caja(2, 0.94, 0.3, C.tinta, 0, 1.25, 1.28).malla(mate, tomate)
  const rotular = crearRotulo(1.85, 0.8, tomate, 0, 1.25, 1.44)

  return {
    actualizar({ seg }) {
      const { quedan, descanso, suena } = pomodoro
      rotular(`${dos(Math.floor(quedan / 60))}:${dos(quedan % 60)}`, descanso ? '#8fe6a2' : C.crema, 0.8)
      const v = suena && !quieto ? 1 : 0
      tomate.rotation.z = Math.sin(seg * 48) * 0.07 * v
      tomate.position.y = S1 + Math.abs(Math.sin(seg * 13)) * 0.22 * v
    },
  }
}
