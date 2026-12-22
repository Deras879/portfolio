import {
  Box3,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Path,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Idioma } from '../../idioma.ts'
import { CATEGORIAS, ROTULOS } from '../../paradas.ts'
import { crearRotulo, LETRA } from '../letreros.ts'
import type { Obra, Zona } from '../obra.ts'
import { C, TONOS_GASTO } from '../paleta.ts'
import { S2 } from '../plano.ts'
import { CINTA, Z_CINTA } from '../paquetes.ts'
import { amortiguar, crearPantalla, Taller } from '../taller.ts'

const GIRO_RODILLO = 7

/** El piso naranja: el teléfono, la cinta, el control de sesión y el servidor. */
export function crearBackend(obra: Obra): Zona {
  const { escena, materiales: { mate }, luces, peticiones, pulsables, quieto } = obra
  const fijo = new Taller()

  // Tuberías y lámparas del fondo.
  const tuberia = (puntos: [number, number][], r: number, color: string) =>
    fijo.pieza(new TubeGeometry(new CatmullRomCurve3(puntos.map(([x, y]) => new Vector3(x, y, -5.3))), 2, r, 8), color)
  tuberia([[2.4, -12], [31.8, -12]], 0.16, '#a8431b')
  tuberia([[2.4, -12.45], [31.8, -12.45]], 0.1, '#7d2a16')
  tuberia([[2.4, -16.6], [31.8, -16.6]], 0.12, '#a8431b')
  for (const x of [9.4, 16.2, 23.4, 30.6]) tuberia([[x, -11.2], [x, S2]], 0.13, '#a8431b')
  const pantallas = new Taller()
  const bombillas = new Taller()
  for (const x of [5, 12.4, 25.8, 36, 43.6]) {
    fijo.tubo(0.03, 0.03, 1, C.tinta, x, -11.7, -1.6, 6)
    pantallas.pieza(new ConeGeometry(0.5, 0.42, 24, 1, true), C.amarillo, x, -12.35, -1.6)
    bombillas.bola(0.17, '#fff3c4', x, -12.5, -1.6)
  }
  pantallas.malla(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.6 }), escena, false)
  bombillas.malla(obra.materiales.plano, escena, false)

  // La cinta por la que viajan las peticiones.
  fijo.caja(12.4, 0.26, 1.3, C.tinta, 14.3, CINTA - 0.14, Z_CINTA, 0.12)
  for (let x = 9; x <= 20; x += 2.75) fijo.caja(0.24, 0.7, 1, '#7d2a16', x, S2 + 0.35, Z_CINTA)
  const rodillo = new Taller()
    .pieza(new CylinderGeometry(0.17, 0.17, 1.34, 12), '#5b3a5e', 0, 0, 0, { rx: Math.PI / 2 })
    .caja(0.07, 0.03, 1.3, '#a184a4', 0, 0.165, 0, 0)
  const rodillos = new InstancedMesh(rodillo.geometria(), mate, 20)
  rodillos.castShadow = rodillos.receiveShadow = true
  const o = new Object3D()
  let vuelta = 0
  const girarRodillos = () => {
    o.rotation.z = -vuelta
    for (let i = 0; i < rodillos.count; i++) {
      o.position.set(8.35 + i * 0.62, CINTA - 0.13, Z_CINTA)
      o.updateMatrix()
      rodillos.setMatrixAt(i, o.matrix)
    }
    rodillos.instanceMatrix.needsUpdate = true
  }
  girarRodillos()
  rodillos.computeBoundingSphere()
  escena.add(rodillos)

  const telefono = crearTelefono(obra)
  pulsables.push({
    parada: 'gastos',
    accion: 'registrar',
    caja: new Box3(new Vector3(4.6, S2, -4.4), new Vector3(7.5, S2 + 5, -3.4)),
  })

  // Control de sesión: la barrera.
  fijo.dentro(12, S2, Z_CINTA, () => {
    for (const z of [-0.95, 0.95]) fijo.caja(0.42, 3.1, 0.34, C.crema, 0, 1.55, z)
    fijo.caja(3.7, 0.95, 0.4, C.tinta, 0, 3.45, 0.95, 0.1).caja(0.5, 0.3, 2.2, C.crema, 0, 3.1, 0)
  })
  const decirControl = crearRotulo(3.5, 0.76, escena, 12, S2 + 3.45, Z_CINTA + 1.17)
  const foco = new MeshStandardMaterial({ color: C.apagado, emissive: C.verde, emissiveIntensity: 0 })
  const bombilla = new Mesh(new SphereGeometry(0.21, 20, 14), foco)
  bombilla.position.set(12, S2 + 2.55, Z_CINTA + 1.16)
  escena.add(bombilla)
  const brazo = new Group()
  const franjas = new Taller()
  for (let i = 0; i < 5; i++) franjas.caja(0.36, 0.2, 0.12, i % 2 ? C.crema : C.rojo, 0.2 + i * 0.36, 0, 0, 0.03)
  franjas.malla(mate, brazo)
  brazo.position.set(12.1, S2 + 1.55, Z_CINTA + 1.2)
  escena.add(brazo)

  // El servidor: una máquina con boca y pilotos.
  const servidor = new Group()
  const pilotos = [new Taller(), new Taller(), new Taller()]
  const armario = new Taller()
    .caja(3.4, 3.5, 2.2, '#5e1f14', 0, 1.75, 0, 0.18)
    .caja(3, 0.8, 0.12, C.tinta, 0, 2.85, 1.1, 0.06)
    .caja(1.3, 1.1, 0.2, C.tinta, -1, 1.35, 1.03, 0.1)
    .tubo(0.42, 0.5, 0.5, C.crema, 0.7, 3.7, 0)
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 4; k++) pilotos[(i + k) % 3].caja(0.2, 0.16, 0.08, C.luz, 0.25 + k * 0.32, 0.8 + i * 0.36, 1.12, 0.02)
  }
  armario.malla(mate, servidor)
  pilotos.forEach((p, i) => p.malla(luces.crear([C.luz, C.verde, '#ff8148'][i], 'gastos', 2.4), servidor, false))
  const decirServidor = crearRotulo(2.8, 0.62, servidor, 0, 2.85, 1.18)
  servidor.position.set(20.6, S2, -3.7)
  escena.add(servidor)

  fijo.malla(mate, escena)

  const engranajes = (
    [
      [1.25, 14.4, -14.1, -5.3, '#b9481d', 0.5],
      [0.8, 16.25, -13.15, -5.3, C.ambar, -0.78],
      [0.55, 12.95, -15.3, -5.3, C.ambar, -1.13],
      [0.62, 22.75, S2 + 1.2, -3.1, C.ambar, 0.9],
      [0.45, 22.72, S2 + 2.2, -3.1, C.crema, -1.25],
    ] as const
  ).map(([r, x, y, z, color, velocidad]) => {
    const malla = engranaje(r, color).malla(mate, escena)
    malla.position.set(x, y, z)
    return { malla, velocidad }
  })

  let idioma: Idioma = 'es'
  let abre = 0
  let golpe = 0
  let agita = 0
  let control: typeof peticiones.control = 'reposo'

  return {
    actualizar({ dt, seg }) {
      const ocupado = peticiones.viajes.length > 0
      if (!quieto) {
        for (const e of engranajes) e.malla.rotation.z += e.velocidad * dt * (ocupado ? 1.6 : 0.55)
        if (ocupado) {
          vuelta += dt * GIRO_RODILLO
          girarRodillos()
        }
      }

      if (control !== peticiones.control) {
        control = peticiones.control
        if (control === 'rechazo') golpe = 1
      }
      const [rotulo, color] = {
        reposo: [ROTULOS.control, C.luz],
        valido: [ROTULOS.jwtValido, C.verde],
        rechazo: [ROTULOS.rechazado, '#ff7a6b'],
      }[control] as [typeof ROTULOS.control, string]
      decirControl(rotulo[idioma], color)
      foco.emissiveIntensity = control === 'reposo' ? 0 : 2.6
      if (control !== 'reposo') foco.emissive.set(control === 'valido' ? C.verde : C.alerta)
      const meta = control === 'valido' ? 1 : 0
      abre = quieto ? meta : amortiguar(abre, meta, 11, dt)
      golpe = amortiguar(golpe, 0, 4, dt)
      brazo.rotation.z = abre * 1.35 + (quieto ? 0 : Math.sin(seg * 50) * 0.05 * golpe)

      const atiende = peticiones.viajes.some((v) => v.pasos[v.paso]?.suceso === 'express')
      decirServidor((atiende ? ROTULOS.peticion : ROTULOS.servidor).es, C.luz, atiende ? 0.42 : 0.52)
      agita = atiende && !quieto ? 1 : amortiguar(agita, 0, 4, dt)
      servidor.scale.set(1 + Math.sin(seg * 34) * 0.014 * agita, 1 - Math.sin(seg * 34) * 0.024 * agita, 1)
      telefono.actualizar(dt)
    },
    idioma(nuevo) {
      idioma = nuevo
      telefono.idioma(nuevo)
    },
  }
}

/** El teléfono de la app: su lista crece con lo que se registra. */
function crearTelefono({ escena, materiales: { mate }, peticiones, quieto }: Obra) {
  const grupo = new Group()
  new Taller().caja(2.7, 4.9, 0.4, C.tinta, 0, 2.5, 0, 0.3).malla(mate, grupo)
  const { g, textura } = crearPantalla(2.4, 4.473, 183.4, grupo, 0, 2.5, 0.21)
  grupo.position.set(6.1, S2, -3.8)
  grupo.rotation.y = 0.14
  escena.add(grupo)

  let idioma: Idioma = 'es'
  const barras = peticiones.sumas.map(() => 0)
  const largo = (suma: number) => (suma ? Math.min(372, 62 * suma + 30) : 0)
  const pildora = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    g.fillStyle = color
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  const pintar = () => {
    g.fillStyle = C.crema
    g.fillRect(0, 0, 440, 820)
    g.fillStyle = C.tinta
    g.font = `850 50px ${LETRA}`
    g.textAlign = 'left'
    g.fillText(ROTULOS.gastos[idioma], 34, 92)
    g.textAlign = 'right'
    g.fillText(String(peticiones.sumas.reduce((a, b) => a + b, 0)), 406, 92)
    CATEGORIAS[idioma].forEach((nombre, i) => {
      const y = 160 + i * 124
      pildora(34, y, 372, 50, 14, '#ecd9bd')
      if (barras[i] > 1) pildora(34, y, barras[i], 50, 14, TONOS_GASTO[i])
      g.fillStyle = C.tinta
      g.textAlign = 'left'
      g.font = `700 30px ${LETRA}`
      g.fillText(nombre, 34, y + 86)
    })
    pildora(34, 690, 372, 92, 46, C.back)
    g.fillStyle = C.tinta
    g.font = `800 38px ${LETRA}`
    g.textAlign = 'center'
    g.fillText(ROTULOS.registrar[idioma], 220, 749)
    textura.needsUpdate = true
  }
  pintar()

  return {
    /** La barra de la categoría crece cuando llega la respuesta. */
    actualizar(dt: number) {
      let cambia = false
      peticiones.sumas.forEach((suma, i) => {
        const meta = largo(suma)
        if (barras[i] === meta) return
        cambia = true
        barras[i] = quieto || meta - barras[i] < 0.5 ? meta : amortiguar(barras[i], meta, 12, dt)
      })
      if (cambia) pintar()
    },
    idioma(nuevo: Idioma) {
      idioma = nuevo
      pintar()
    },
  }
}

function engranaje(r: number, color: string) {
  const dientes = Math.round(r * 11) * 4
  const f = new Shape()
  for (let i = 0; i < dientes; i++) {
    const a = (i / dientes) * Math.PI * 2
    const radio = i % 4 < 2 ? r : r * 0.82
    f[i ? 'lineTo' : 'moveTo'](Math.cos(a) * radio, Math.sin(a) * radio)
  }
  const eje = new Path()
  eje.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true)
  f.holes.push(eje)
  const t = new Taller().pieza(
    new ExtrudeGeometry(f, { depth: 0.2, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }),
    color,
  )
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257
    t.tubo(r * 0.1, r * 0.1, 0.08, C.tinta, Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, 0.23, 12, { rx: Math.PI / 2 })
  }
  return t
}
