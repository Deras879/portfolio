import { CatmullRomCurve3, CubicBezierCurve3, Quaternion, Vector3, type Curve } from 'three'

/**
 * Anatomía de un cable real de 144 fibras: 12 tubos de 12 hebras, con el código
 * de colores TIA-598. El cable entra por la derecha de la portada y las hebras
 * bajan por toda la página: unas acaban en la portada, otras junto a cada proyecto
 * y las últimas, ya ordenadas, en Contacto.
 */
const COLORES = [
  0x1f6fc4, 0xf07d1a, 0x2f9e4f, 0x8a5a34, 0x7b8a92, 0xf4f6f2,
  0xd8262e, 0x1d2324, 0xf7d417, 0x7c4fa3, 0xf2a0b4, 0x3cc4c9,
]
const HEBRAS_POR_TUBO = 12
const HEBRAS_EN_CONTACTO = 40

/** Lo más que se aparta una hebra del centro del haz. */
const RADIO_HAZ = 0.78

export const RADIO_FUNDA = 0.4
export const RADIO_TUBO = 0.082
/** Distancia entre los puntos con los que se dibuja la hebra más larga. */
const PASO = 0.11
const PUNTOS_MIN = 256
const PUNTOS_MAX = 1024
/** Distancia de la cámara al plano de la página (z = 0). */
export const DISTANCIA = 10

/** Rectángulo en píxeles de la página, sin contar el scroll. */
export interface Caja {
  izq: number
  der: number
  arriba: number
  abajo: number
}

/** Lo que la fibra necesita saber de la página. */
export interface Plano {
  ancho: number
  /** Píxeles por unidad 3D, en el plano de la página. */
  unidad: number
  margen: number
  portada: Caja
  nombre: Caja
  /** Especialidad y detalle. */
  textos: Caja
  tituloProyectos: Caja
  /** Título, frase y enlaces de Contacto. */
  contacto: Caja
  /** Franjas libres por las que baja el haz, de arriba abajo. */
  carriles: Caja[]
  /** El carril al que las hebras llegan otra vez dentro del cable. */
  origen?: Caja
  /** Títulos, proyectos y etapas: a cada uno le llega una hebra. */
  destinos: Caja[]
  /** Textos e imágenes que las hebras sueltas deben esquivar. */
  obstaculos: Caja[]
}

export interface Tubo {
  curva: Curve<Vector3>
  radio: number
  color: number
}

export interface Hebra {
  /** Recorrido completo, para dibujarla o para seguirla con una cámara. */
  puntos: Vector3[]
  largo: number
  color: number
  radio: number
  /** Desfase, de 0 a 1, de los pulsos de luz. */
  fase: number
  /** Distancia entre pulsos. */
  separacion: number
  /** Si su punta se queda encendida cuando llega a la pantalla. */
  destino: boolean
}

/** Azar con semilla (mulberry32): el haz es siempre el mismo. */
function crearAzar(semilla: number) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const mezclar = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Puntos seguidos de una curva. En las largas hace la misma cuenta que CatmullRomCurve3
 * (centrípeta), pero prepara cada segmento una sola vez: al cambiar de idioma se nota.
 */
function muestrear(camino: Curve<Vector3>) {
  if (!(camino instanceof CatmullRomCurve3)) return camino.getPoints(200)
  const p = camino.points
  const n = p.length
  const previo = p[0].clone().multiplyScalar(2).sub(p[1])
  const posterior = p[n - 1].clone().multiplyScalar(2).sub(p[n - 2])
  const puntos = [p[0].clone()]
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [p[i - 1] ?? previo, p[i], p[i + 1], p[i + 2] ?? posterior]
    const salto = (q: Vector3, r: Vector3) => Math.sqrt(q.distanceTo(r))
    const bc = salto(b, c) || 1
    const ab = salto(a, b) || bc
    const cd = salto(c, d) || bc
    const eje = (k: 'x' | 'y' | 'z') => {
      const m0 = ((b[k] - a[k]) / ab - (c[k] - a[k]) / (ab + bc) + (c[k] - b[k]) / bc) * bc
      const m1 = ((c[k] - b[k]) / bc - (d[k] - b[k]) / (bc + cd) + (d[k] - c[k]) / cd) * bc
      const c2 = 3 * (c[k] - b[k]) - 2 * m0 - m1
      const c3 = 2 * (b[k] - c[k]) + m0 + m1
      return (t: number) => b[k] + t * (m0 + t * (c2 + t * c3))
    }
    const [x, y, z] = [eje('x'), eje('y'), eje('z')]
    const pasos = Math.max(1, Math.ceil(b.distanceTo(c) / (PASO / 2)))
    for (let j = 1; j <= pasos; j++)
      puntos.push(new Vector3(x(j / pasos), y(j / pasos), z(j / pasos)))
  }
  return puntos
}

/** Distancia desde el inicio hasta cada punto. */
function distancias(puntos: Vector3[]) {
  let suma = 0
  return puntos.map((p, i) => (suma += i ? p.distanceTo(puntos[i - 1]) : 0))
}

/** Los mismos puntos, repartidos a distancias iguales. */
function repartir(puntos: Vector3[], recorrido: number[], cuantos: number) {
  const largo = recorrido[recorrido.length - 1]
  let i = 1
  return Array.from({ length: cuantos }, (_, k) => {
    const s = (largo * k) / (cuantos - 1)
    while (i < puntos.length - 1 && recorrido[i] < s) i++
    const t = (s - recorrido[i - 1]) / (recorrido[i] - recorrido[i - 1] || 1)
    return new Vector3().lerpVectors(puntos[i - 1], puntos[i], Math.min(1, t))
  })
}

export interface Cable {
  /** Alturas entre las que las hebras van dentro del cable, de arriba abajo. */
  funda?: { arriba: number; abajo: number }
  tubos: Tubo[]
  hebras: Hebra[]
  /** Puntos de cada hebra, repartidos a distancias iguales. */
  puntos: number
}

export function crearCable(plano: Plano): Cable {
  const { ancho, unidad: u, margen, portada, nombre, textos } = plano
  const { tituloProyectos, contacto: cierre, carriles, origen, destinos, obstaculos } = plano
  let azar = crearAzar(598)
  /** Tubo del que salen las hebras que se están trazando. */
  let tuboActual = 0
  /** De píxeles de página a coordenadas 3D. */
  const en = (x: number, y: number, z = 0) => new Vector3((x - ancho / 2) / u, -y / u, z)

  // Con sitio a la derecha del nombre, el cable se abre ahí; si no, bajo el texto.
  const aLaDerecha = ancho - nombre.der > 3.2 * u
  const boca = aLaDerecha
    ? en(mezclar(nombre.der, ancho, 0.62), portada.arriba + (portada.abajo - portada.arriba) * 0.3, 0)
    : en(ancho * 0.74, textos.abajo + 1.15 * u, 0)
  const rumbo = new Vector3(-0.42, -0.86, 0.3).normalize()
  const giro = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), rumbo)

  const borde = en(ancho, 0).x
  const tubos: Tubo[] = [
    {
      // Entra por el borde derecho: ahí el rebote del scroll no puede enseñar el corte.
      curva: new CubicBezierCurve3(
        new Vector3(borde + 1.6, boca.y + 0.75, 0),
        new Vector3(mezclar(boca.x, borde, 0.7), boca.y + 1.15, 0),
        boca.clone().addScaledVector(rumbo, -0.9),
        boca,
      ),
      radio: RADIO_FUNDA,
      color: 0xffcc00,
    },
  ]

  // La vuelta final: las hebras bajan en columnas entre el texto de Contacto y el borde
  // derecho, y giran bajo él. En pantallas estrechas la vuelta es más alta que ancha.
  const altoVuelta = 2.4
  const anchoVuelta = Math.max(0.3, Math.min(altoVuelta, (ancho * 0.94 - cierre.der) / u - 0.4))
  const radioVuelta = 0.45
  const centro = en(ancho * 0.94, cierre.abajo + 0.75 * u)
  centro.x -= anchoVuelta + radioVuelta
  centro.y += radioVuelta

  // El cauce: por dónde baja el haz. `ancho` es la parte de su grosor natural que conserva.
  const medioTitulo = (tituloProyectos.arriba + tituloProyectos.abajo) / 2
  const inicioCauce = boca.clone().addScaledVector(rumbo, 1.5).setZ(0.2)
  const tramos: { p: Vector3; ancho: number }[] = [
    inicioCauce,
    en(mezclar(margen, ancho, aLaDerecha ? 0.66 : 0.5), mezclar(-boca.y * u, portada.abajo, 0.72)),
    en(ancho * 0.72, portada.abajo),
    en(ancho * 0.87, medioTitulo),
  ]
    // Siempre hacia abajo: en pantallas bajas el cable se abre cerca del final de la portada.
    .filter((p, i) => i === 0 || p.y < inicioCauce.y - 0.6)
    .map((p) => ({ p, ancho: 1 }))

  // Alturas entre las que las hebras vuelven a la funda amarilla.
  let alturas: number[] | undefined
  carriles.forEach((c, i) => {
    const arriba = en((c.izq + c.der) / 2, c.arriba)
    const abajo = en((c.izq + c.der) / 2, c.abajo)
    const medio = (c.der - c.izq) / 2 / u
    const cabe = Math.min(1, (medio * 0.62) / RADIO_HAZ)
    if (i > 0) {
      // Cruza de lado en el hueco entre dos grupos, y entra y sale de él en vertical.
      const antes = tramos[tramos.length - 1]
      const caida = (antes.p.y - arriba.y) / 2
      const cruce = new CubicBezierCurve3(
        antes.p,
        antes.p.clone().setY(antes.p.y - caida),
        arriba.clone().setY(arriba.y + caida),
        arriba,
      )
      if (origen && c.arriba === origen.arriba) alturas = [cruce.getPoint(0.3).y, cruce.getPoint(0.86).y]
      for (const t of [0.2, 0.35, 0.5, 0.65, 0.8])
        tramos.push({ p: cruce.getPoint(t), ancho: mezclar(antes.ancho, cabe, t) })
    }
    // Dentro del carril ondula un poco, sin salirse.
    const pasos = Math.max(2, Math.round((arriba.y - abajo.y) / 1.2))
    const ondas = Math.max(1, Math.round((arriba.y - abajo.y) / 4))
    for (let k = 0; k <= pasos; k++) {
      const p = arriba.clone().lerp(abajo, k / pasos)
      p.x += Math.sin((k / pasos) * ondas * Math.PI) * medio * 0.18
      tramos.push({ p, ancho: cabe })
    }
  })

  const cauce = new CatmullRomCurve3(
    tramos.map(({ p }) => p),
    false,
    'centripetal',
  )
  cauce.arcLengthDivisions = tramos.length * 24
  const largoCauce = cauce.getLength()
  // Lo consultan todas las hebras muchas veces: se calcula una sola vez, cada 0,1 unidades.
  const pasosCauce = Math.ceil(largoCauce / 0.1)
  const centros = cauce.getSpacedPoints(pasosCauce)
  const enCauce = (s: number) => {
    const k = Math.min(1, s / largoCauce) * pasosCauce
    const i = Math.min(pasosCauce - 1, Math.floor(k))
    return centros[i].clone().lerp(centros[i + 1], k - i)
  }
  const tangenteEn = (s: number) => {
    const i = Math.round(Math.min(1, s / largoCauce) * pasosCauce)
    return centros[Math.min(pasosCauce, i + 1)]
      .clone()
      .sub(centros[Math.max(0, i - 1)])
      .normalize()
  }

  /** Grosor del haz a una altura dada. */
  function anchoEn(y: number) {
    const i = tramos.findIndex(({ p }) => p.y <= y)
    if (i < 0) return 1
    if (i === 0) return tramos[0].ancho
    const [a, b] = [tramos[i - 1], tramos[i]]
    return mezclar(a.ancho, b.ancho, (a.p.y - y) / (a.p.y - b.p.y))
  }

  // El cable otra vez cerrado: la funda y, por sus dos bocas, los doce tubos.
  const asoma = 0.95
  const [s0, s1] = alturas
    ? alturas.map((y) => (centros.findIndex((p) => p.y <= y) / pasosCauce) * largoCauce)
    : [Infinity, Infinity]
  /** Eje de un tubo a `s` del inicio del cauce: junto a los demás en la funda, abierto fuera. */
  function enTubo(s: number, tubo: number) {
    const fuera = Math.max(0, s0 - s, s - s1)
    const g = (tubo / COLORES.length) * Math.PI * 2
    const r = RADIO_FUNDA - RADIO_TUBO - 0.03 + Math.min(1, fuera / asoma) ** 2 * 0.12
    const tangente = tangenteEn(s)
    return enCauce(s)
      .add(new Vector3(-tangente.y, tangente.x, 0).normalize().multiplyScalar(Math.cos(g) * r))
      .setZ(Math.sin(g) * r)
  }
  let funda: Cable['funda']
  if (alturas) {
    const curva = (desde: number, hasta: number, punto: (s: number) => Vector3) =>
      new CatmullRomCurve3(
        Array.from({ length: 25 }, (_, i) => punto(mezclar(desde, hasta, i / 24))),
        false,
        'centripetal',
      )
    tubos.push({ curva: curva(s0, s1, enCauce), radio: RADIO_FUNDA, color: 0xffcc00 })
    COLORES.forEach((color, i) => {
      // Cortados a mano: cada uno asoma lo suyo.
      const corte = (k: number) => asoma * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.4 + k)))
      tubos.push({
        curva: curva(s0 - corte(0), s1 + corte(1), (s) => enTubo(s, i)),
        radio: RADIO_TUBO,
        color,
      })
    })
    funda = { arriba: enCauce(s0 - asoma).y, abajo: enCauce(s1 + asoma).y }
  }

  /** Punto del cauce, a `s` de su inicio, para una hebra que gira despacio alrededor del centro. */
  function seguir(s: number, angulo: number, radio: number, tubo: number) {
    const fuera = Math.max(0, s0 - s, s - s1)
    if (fuera < asoma) return enTubo(s, tubo)
    const centro = enCauce(s)
    const tangente = tangenteEn(s)
    const a = angulo + s * 0.32
    const r = radio * (1 + 0.5 * Math.sin(s * 0.41 + angulo)) * anchoEn(centro.y)
    return centro
      .add(new Vector3(-tangente.y, tangente.x, 0).normalize().multiplyScalar(Math.cos(a) * r))
      .setZ(Math.sin(a) * r)
  }

  /** ¿Pasa por detrás de alguno de estos textos? */
  function tapa(puntos: Vector3[], cajas: Caja[]) {
    const aire = 0.12 * u
    const centro = (portada.arriba + portada.abajo) / 2
    return puntos.some((p) => {
      const escala = DISTANCIA / (DISTANCIA - p.z)
      const x = ancho / 2 + p.x * u * escala
      const y = -p.y * u
      const yPortada = centro + (y - centro) * escala
      return cajas.some(
        (c) =>
          x > c.izq - aire &&
          x < c.der + aire &&
          ((y > c.arriba - aire && y < c.abajo + aire) ||
            (yPortada > c.arriba - aire && yPortada < c.abajo + aire)),
      )
    })
  }

  const suave = (puntos: Vector3[]) => new CatmullRomCurve3(puntos, false, 'centripetal')
  const cajas = [nombre, textos, tituloProyectos]
  const todo = [...cajas, cierre, ...destinos, ...obstaculos]
  // Ninguna hebra suelta sale del cable cerrado ni pasa por delante.
  if (funda) todo.push({ izq: 0, der: ancho, arriba: -funda.arriba * u, abajo: -funda.abajo * u })

  /** Hebra corta: se abre y cae, sin salir de la portada. */
  function enPortada(inicio: Vector3, salida: Vector3) {
    for (let intento = 0; ; intento++) {
      const encoge = 1 - intento * 0.03
      const g = azar() * Math.PI * 2
      const r = Math.sqrt(azar()) * encoge
      const lado = new Vector3(Math.cos(g) * r * 1.15 + 0.12, Math.sin(g) * r * 0.35, Math.sin(g) * r * 0.75)
      const l = (1.3 + azar() * 2.9) * encoge
      const punto = (avance: number, abre: number, cae: number) =>
        inicio
          .clone()
          .addScaledVector(salida, l * avance)
          .addScaledVector(lado, l * abre)
          .add(new Vector3(0, -cae * l, 0))
      const curva = new CubicBezierCurve3(
        inicio,
        punto(0.32, 0.04, 0),
        punto(0.5, 0.4, 0.05),
        punto(0.5, 0.75, 0.45 + azar() * 0.25),
      )
      if (intento > 25 || !tapa(curva.getPoints(24), cajas)) return curva
    }
  }

  /** Hebra larga: se une al cauce y lo sigue `hasta` esa distancia; luego, su propio final. */
  function porElCauce(
    inicio: Vector3,
    salida: Vector3,
    hasta: number,
    final: (p: Vector3, tangente: Vector3) => Vector3[],
    calma = 0,
  ) {
    const angulo = azar() * Math.PI * 2
    const radio = 0.1 + Math.sqrt(azar()) * 0.42
    const puntos = [inicio, inicio.clone().addScaledVector(salida, 0.45)]
    const pasos = Math.max(3, Math.round(hasta / 0.9))
    const paradas = Array.from({ length: pasos }, (_, i) => ((i + 1) / pasos) * hasta)
      // Cerca del cable manda el tubo: entra y sale por su eje.
      .filter((s) => s < s0 - asoma - 0.6 || s > s1 + asoma + 0.6)
    if (hasta > s1) {
      const n = Math.ceil((s1 - s0 + 2 * asoma) / 0.3)
      for (let i = 0; i <= n; i++) paradas.push(mezclar(s0 - asoma + 0.01, s1 + asoma - 0.01, i / n))
      paradas.sort((a, b) => a - b)
    }
    for (const s of paradas)
      puntos.push(seguir(s, angulo, radio * (1 - (calma * s * 0.5) / largoCauce), tuboActual))
    const ultimo = puntos[puntos.length - 1]
    return suave([...puntos, ...final(ultimo, tangenteEn(hasta))])
  }

  /** ¿Pasa el final de la hebra, ya fuera del haz, por detrás de algo? Valga donde valga el scroll. */
  function finalTapa(curva: CatmullRomCurve3, tramosFinales: number) {
    const desde = 1 - (tramosFinales + 1) / (curva.points.length - 1)
    for (let i = 0; i <= 40; i++) {
      const p = curva.getPoint(mezclar(desde, 1, i / 40))
      const escala = DISTANCIA / (DISTANCIA - p.z)
      const x = ancho / 2 + p.x * u * escala
      const y = -p.y * u
      const aire = 0.15 * u
      // Lo que está más cerca o más lejos que la página se adelanta o se retrasa con el scroll.
      const desliz = (Math.abs(escala - 1) * (portada.abajo - portada.arriba)) / 2 + aire
      const choca = todo.some(
        (c) =>
          x > c.izq - aire && x < c.der + aire && y > c.arriba - desliz && y < c.abajo + desliz,
      )
      if (choca) return true
    }
    return false
  }

  /** Se suelta del haz y termina a un lado, donde haya sitio. */
  function suelta(inicio: Vector3, salida: Vector3) {
    for (let intento = 0; intento < 14; intento++) {
      const hasta = mezclar(Math.min(8, largoCauce * 0.4), largoCauce * 0.95, azar())
      const l = (0.8 + azar() * 1.7) * (1 - intento * 0.04)
      const sentido = azar() < 0.5 ? -1 : 1
      const z = azar() - 0.4
      const curva = porElCauce(inicio, salida, hasta, (p, tangente) => {
        const lado = new Vector3(-tangente.y, tangente.x, 0).multiplyScalar(sentido).setZ(z)
        return [0.33, 0.66, 1].map((k) =>
          p.clone().addScaledVector(tangente, l * k).addScaledVector(lado, l * k * k * 0.75),
        )
      })
      if (!finalTapa(curva, 3)) return curva
    }
    // Sin sitio a los lados, termina dentro del propio haz.
    return porElCauce(inicio, salida, largoCauce * (0.4 + azar() * 0.5), () => [])
  }

  /** Se enciende junto a un título, por el lado desde el que le llega el haz. */
  function alTitulo(inicio: Vector3, salida: Vector3, titulo: Caja) {
    const y = (titulo.arriba + titulo.abajo) / 2
    // Se separa del haz un poco antes de la altura del título, pero ya por debajo de lo que haya encima.
    const techo = Math.max(0, ...todo.filter((c) => c.abajo <= titulo.arriba).map((c) => c.abajo))
    const caida = Math.min(1.3, Math.max(0.3, (y - techo) / u))
    let hasta = 0
    while (hasta < largoCauce && enCauce(hasta).y > -y / u + caida) hasta += 0.1
    const haz = enCauce(hasta)
    const porLaDerecha = haz.x > en((titulo.izq + titulo.der) / 2, 0).x
    const fin = en(porLaDerecha ? titulo.der + 0.3 * u : titulo.izq - 0.3 * u, y)
    return porElCauce(inicio, salida, Math.min(hasta, largoCauce), (p, tangente) => {
      const giroFinal = new CubicBezierCurve3(
        p,
        p.clone().addScaledVector(tangente, caida * 0.7),
        new Vector3(mezclar(fin.x, p.x, 0.65), fin.y, 0),
        fin,
      )
      return giroFinal.getPoints(8).slice(1)
    })
  }

  /** Las últimas bajan en orden junto a Contacto, giran en paralelo y acaban en diagonal. */
  function enContacto(inicio: Vector3, salida: Vector3, k: number) {
    const parte = k / (HEBRAS_EN_CONTACTO - 1)
    const radioX = radioVuelta + parte * anchoVuelta
    const radioY = radioVuelta + parte * altoVuelta
    const fin = mezclar(en(margen, 0).x, centro.x, parte * 0.8)
    return porElCauce(
      inicio,
      salida,
      largoCauce,
      (p) => {
        // Arcos concéntricos, como los carriles de una pista: ninguna hebra se cruza.
        const x = centro.x + radioX
        const baja = p.y - centro.y
        const columna = [0.14, 0.28, 0.42, 0.56, 0.7, 0.85].map((a) => {
          const t = Math.min(1, a / 0.7)
          const abre = t * t * (3 - 2 * t)
          return new Vector3(mezclar(p.x, x, abre), p.y - baja * a, p.z * (1 - abre))
        })
        const curva = [0, 22, 45, 68, 90].map((grados) => {
          const g = (grados * Math.PI) / 180
          return new Vector3(
            centro.x + Math.cos(g) * radioX,
            centro.y - Math.sin(g) * radioY,
            0,
          )
        })
        const recta = [0.33, 0.66, 1].map(
          (a) => new Vector3(mezclar(centro.x, fin, a), centro.y - radioY, 0),
        )
        return [...columna, ...curva, ...recta]
      },
      1,
    )
  }

  const caminos: { camino: Curve<Vector3>; datos: Omit<Hebra, 'puntos' | 'largo'> }[] = []
  // Una hebra de cada tubo puede ir a un título; la del sexto, blanca, al de la sección.
  const titulos = new Map([[5, tituloProyectos]])
  destinos.slice(0, COLORES.length - 1).forEach((d, k) => titulos.set(k < 5 ? k : k + 1, d))
  let contacto = 0

  COLORES.forEach((color, i) => {
    azar = crearAzar(598 + i * 100)
    tuboActual = i
    const angulo = (i / COLORES.length) * Math.PI * 2
    const fuera = new Vector3(Math.cos(angulo), 0, Math.sin(angulo))
    const largo = 0.55 + azar() * 0.75
    const punto = (avance: number, abre: number) =>
      fuera
        .clone()
        .multiplyScalar(RADIO_FUNDA - RADIO_TUBO - 0.03 + abre)
        .setY(avance)
        .applyQuaternion(giro)
        .add(boca)
    const curva = new CubicBezierCurve3(
      punto(-0.4, 0),
      punto(largo * 0.35, 0),
      punto(largo * 0.7, largo * 0.1),
      punto(largo, largo * 0.28),
    )
    tubos.push({ curva, radio: RADIO_TUBO, color })

    const salida = curva.getTangent(1)
    for (let j = 0; j < HEBRAS_POR_TUBO; j++) {
      // Semilla propia: si un texto cambia de ancho, solo se mueven las hebras que lo rozan.
      azar = crearAzar(599 + i * 100 + j)
      const g = azar() * Math.PI * 2
      const inicio = curva
        .getPoint(0.96)
        .add(new Vector3(Math.cos(g), 0, Math.sin(g)).multiplyScalar(RADIO_TUBO * 0.6 * azar()))
      const titulo = j === 6 ? titulos.get(i) : undefined
      const esContacto = j > 6 && contacto < HEBRAS_EN_CONTACTO
      const camino =
        j < 6
          ? enPortada(inicio, salida)
          : titulo
            ? alTitulo(inicio, salida, titulo)
            : esContacto
              ? enContacto(inicio, salida, contacto++)
              : suelta(inicio, salida)
      caminos.push({
        camino,
        datos: {
          color,
          radio: titulo ? 0.026 : esContacto ? 0.014 : 0.011 + azar() * 0.007,
          fase: azar(),
          separacion: 4.5 + azar() * 5,
          destino: Boolean(titulo) || esContacto,
        },
      })
    }
  })

  const trazos = caminos.map(({ camino, datos }) => {
    const seguidos = muestrear(camino)
    const recorrido = distancias(seguidos)
    return { datos, seguidos, recorrido, largo: recorrido[recorrido.length - 1] }
  })
  const mayor = Math.max(...trazos.map(({ largo }) => largo))
  const puntos = Math.min(PUNTOS_MAX, Math.max(PUNTOS_MIN, Math.ceil(mayor / PASO)))
  const hebras = trazos.map(({ datos, seguidos, recorrido, largo }) => ({
    ...datos,
    puntos: repartir(seguidos, recorrido, puntos),
    largo,
  }))

  return { tubos, hebras, puntos, funda }
}
