import { expect, test } from 'vitest'
import { crearCable, DISTANCIA, RADIO_FUNDA, type Caja, type Plano } from './cable.ts'

const caja = (izq: number, arriba: number, ancho: number, alto: number): Caja => ({
  izq,
  der: izq + ancho,
  arriba,
  abajo: arriba + alto,
})

/** Una página con cuatro grupos, como la real, y la fibra alternando de lado. */
function pagina(ancho: number, alto: number): Plano {
  const movil = ancho < 600
  const unidad = Math.max(66, Math.min(ancho / 10, alto / 6.3))
  const margen = movil ? 20 : 51
  const franja = movil ? 68 : 218
  const altoGrupo = 900
  const hueco = movil ? 240 : 410
  const inicio = alto + 400
  const grupos = [0, 1, 2, 3].map((i) => {
    const arriba = inicio + i * (altoGrupo + hueco)
    const derecha = i % 2 === 0
    const izq = derecha ? margen : franja + 16
    return {
      carril: caja(derecha ? ancho - franja : 0, arriba, franja, altoGrupo),
      titulos: [40, 480].map((y) => caja(izq, arriba + y, 180, 60)),
      texto: [110, 550].map((y) => caja(izq, arriba + y, ancho - franja - 16 - margen, 340)),
    }
  })
  const fin = inicio + 4 * (altoGrupo + hueco)
  return {
    ancho,
    unidad,
    margen,
    portada: caja(0, 0, ancho, alto),
    nombre: caja(margen, 80, movil ? 275 : 650, movil ? 160 : 360),
    textos: caja(margen, movil ? 270 : 520, movil ? 280 : 600, 100),
    tituloProyectos: caja(margen, alto + 176, movil ? 200 : 460, 100),
    contacto: caja(margen, fin, movil ? 270 : 760, 420),
    carriles: [...grupos.map((g) => g.carril), caja(ancho - franja, fin, franja, unidad)],
    origen: grupos[3].carril,
    destinos: grupos.flatMap((g) => g.titulos),
    obstaculos: grupos.flatMap((g) => g.texto),
  }
}

const PANTALLAS = [
  [375, 812],
  [1280, 800],
]

test.each(PANTALLAS)('a %i px cada título recibe su hebra y ninguna tapa un texto', (ancho, alto) => {
  const plano = pagina(ancho, alto)
  const { hebras, puntos } = crearCable(plano)
  const { unidad: u } = plano
  const enPagina = (p: { x: number; y: number; z: number }) => ({
    x: ancho / 2 + (p.x * u * DISTANCIA) / (DISTANCIA - p.z),
    y: -p.y * u,
  })

  expect(hebras).toHaveLength(144)
  const puntas = hebras.filter((h) => h.destino).map((h) => enPagina(h.puntos[puntos - 1]))
  const titulos = [plano.tituloProyectos, ...plano.destinos]
  // Una por título y las 40 que terminan ordenadas en Contacto.
  expect(puntas).toHaveLength(titulos.length + 40)
  for (const t of titulos) {
    const cerca = puntas.filter(
      ({ x, y }) => y > t.arriba && y < t.abajo && x > t.izq - 0.4 * u && x < t.der + 0.4 * u,
    )
    expect(cerca).toHaveLength(1)
  }

  const textos = [...plano.destinos, ...plano.obstaculos, plano.contacto]
  const tapados = hebras
    .flatMap((h) => h.puntos.map(enPagina))
    .filter(({ x, y }) => textos.some((c) => x > c.izq && x < c.der && y > c.arriba && y < c.abajo))
  expect(tapados).toEqual([])
})

test.each(PANTALLAS)('a %i px las hebras llegan a la última etapa por dentro de la funda', (ancho, alto) => {
  const { tubos, hebras } = crearCable(pagina(ancho, alto))
  const fundas = tubos.filter((t) => t.radio === RADIO_FUNDA)
  expect(fundas).toHaveLength(2)

  const eje = fundas[1].curva.getPoints(200)
  const [arriba, abajo] = [eje[0].y - 0.4, eje[200].y + 0.4]
  const dentro = hebras.flatMap((h) => h.puntos.filter((p) => p.y < arriba && p.y > abajo))
  expect(dentro.length).toBeGreaterThan(40)
  const fuera = dentro.filter((p) => Math.min(...eje.map((e) => e.distanceTo(p))) > RADIO_FUNDA)
  expect(fuera).toEqual([])
})
