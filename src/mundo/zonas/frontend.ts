import { ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three'
import terraza from '../../imagenes/torre-terraza.webp'
import { LETRA } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C } from '../paleta.ts'
import { S1 } from '../plano.ts'
import { ENCUADRES } from '../recorrido.ts'
import { crearAzar, crearPantalla, Taller } from '../taller.ts'

const POMODORO = 25 * 60

/** El piso turquesa: el globo de Countries, la Torre Vigía y el Pomodoro. */
export function crearFrontend({ escena, materiales: { mate }, luces, quieto }: Obra): Zona {
  const fijo = new Taller()

  // Henry: el globo de Countries.
  fijo.dentro(25.2, S1, -3.9, () => {
    fijo.caja(2.6, 0.9, 1.6, '#0f5f66', 0, 0.45, 0).tubo(0.09, 0.09, 0.5, C.amarillo, 0, 1.1, 0)
  })
  const globo = new Group()
  const mundo = new Taller().bola(1.05, '#2f7fd6', 0, 0, 0)
  for (const [la, lo, s] of [[0.4, 0.2, 0.6], [-0.4, 0.6, 0.5], [0.5, 2, 0.7], [-0.1, 2.9, 0.55], [0.3, 4, 0.75], [-0.5, 4.9, 0.45], [0.9, 5.4, 0.4]]) {
    mundo.bola(s, '#7fce7a', 0.546 * Math.cos(la) * Math.cos(lo), Math.sin(la) * 0.55, 0.546 * Math.cos(la) * Math.sin(lo))
  }
  mundo.malla(mate, globo)
  globo.position.set(25.2, S1 + 2.25, -3.9)
  globo.rotation.z = 0.35
  escena.add(globo)

  // Torre Vigía, sobre una base que gira.
  const torre = new Group()
  torre.position.set(17.8, S1 + 0.65, -3.4)
  escena.add(torre)
  fijo.tubo(2.1, 2.3, 0.6, C.crema, 17.8, S1 + 0.3, -3.4, 48)
  const azar = crearAzar(11)
  const plantas = new Taller()
  const cristales = [new Taller(), new Taller()]
  for (let p = 0; p < 9; p++) {
    plantas.caja(2.3, 0.1, 2.3, '#e9f2ee', 0, p * 0.52, 0, 0.03).caja(1.9, 0.42, 1.9, '#24465a', 0, p * 0.52 + 0.26, 0, 0.02)
    for (let c = 0; c < 4; c++) {
      for (let v = 0; v < 3; v++) {
        if (azar() < 0.3) continue
        const cristal = cristales[azar() > 0.5 ? 1 : 0]
        cristal.dentro(0, 0, 0, () => cristal.caja(0.44, 0.3, 0.03, C.luz, (v - 1) * 0.58, p * 0.52 + 0.26, 0.96, 0), {
          ry: (c * Math.PI) / 2,
        })
      }
    }
  }
  plantas.caja(2.3, 0.1, 2.3, '#e9f2ee', 0, 9 * 0.52, 0, 0.03).malla(mate, torre)
  cristales[0].malla(luces.crear(C.luz, 'torre', 1.5), torre, false)
  cristales[1].malla(luces.crear('#ffb45c', 'torre', 1.4), torre, false)
  const enTorre = ENCUADRES.find((e) => e.id === 'torre')!.t

  // La captura real, colgada como cartel.
  fijo.caja(5, 3, 0.16, C.tinta, 13, S1 + 3.9, -5.2)
  const foto = new TextureLoader().load(terraza)
  foto.colorSpace = SRGBColorSpace
  foto.anisotropy = 8
  const cartel = new Mesh(new PlaneGeometry(4.75, 2.72), new MeshBasicMaterial({ map: foto }))
  cartel.position.set(13, S1 + 3.9, -5.11)
  escena.add(cartel)

  // Pomodoro: un tomate que cuenta de verdad.
  fijo.dentro(6.6, S1, -3.4, () => {
    fijo.bola(1.55, C.rojo, 0, 1.4, 0, { sy: 0.86 })
    for (let i = 0; i < 6; i++) {
      const [c, s] = [Math.cos(i * 1.047), Math.sin(i * 1.047)]
      fijo.pieza(new ConeGeometry(0.26, 1.1, 8), '#3f9b52', c * 0.42, 2.72, s * 0.42, { rx: s * 1.35, rz: -c * 1.35 })
    }
    fijo.tubo(0.08, 0.12, 0.5, '#2c7440', 0, 2.95, 0).caja(2.1, 0.98, 0.3, C.tinta, 0, 1.35, 1.42)
  })
  fijo.malla(mate, escena)
  const reloj = crearPantalla(1.95, 0.84, 220, escena, 6.6, S1 + 1.35, -1.82)
  let segundo = -1
  const contar = (seg: number) => {
    const quedan = POMODORO - (Math.floor(seg) % POMODORO)
    if (quedan === segundo) return
    segundo = quedan
    const { g, ancho, alto } = reloj
    g.fillStyle = C.tinta
    g.fillRect(0, 0, ancho, alto)
    g.fillStyle = C.crema
    g.font = `900 ${alto * 0.78}px ${LETRA}`
    g.textAlign = 'center'
    const dos = (n: number) => String(n).padStart(2, '0')
    g.fillText(`${dos(Math.floor(quedan / 60))}:${dos(quedan % 60)}`, ancho / 2, alto * 0.77)
    reloj.textura.needsUpdate = true
  }

  return {
    actualizar({ seg, t }) {
      globo.rotation.y = quieto ? 0.6 : seg * 0.5
      torre.rotation.y = quieto ? 0.5 : 0.5 + (t - enTorre) * 26 + seg * 0.08
      contar(seg)
    },
  }
}
