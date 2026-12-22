import {
  CircleGeometry,
  CubicBezierCurve3,
  CustomBlending,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Float32BufferAttribute,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three'
import { crearCable, RADIO_FUNDA, RADIO_TUBO, type Hebra } from './cable.ts'
import {
  HEBRA_FRAG,
  HEBRA_VERT,
  PLASTICO_FRAG,
  PLASTICO_VERT,
  PUNTA_FRAG,
  PUNTA_VERT,
} from './sombreadores.ts'

const LASER = 0xf0122d
const VIDRIO = 0x2f6f70
const FUNDA = 0xffcc00
const SEGMENTOS = 90
const DISTANCIA = 10
/** Instante elegido para la imagen quieta de "reducir movimiento". */
const INSTANTE_QUIETO = 21.4

function rgb(hex: number) {
  return new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255)
}

/** Una cinta (o un cuadrado) por hebra; el sombreador le da forma con estos atributos. */
function instanciar(posiciones: number[], indices: number[], hebras: Hebra[]) {
  const g = new InstancedBufferGeometry()
  g.instanceCount = hebras.length
  g.setAttribute('position', new Float32BufferAttribute(posiciones, 3))
  g.setIndex(indices)
  const atributo = (nombre: string, valor: (h: Hebra) => number[]) =>
    g.setAttribute(nombre, new InstancedBufferAttribute(new Float32Array(hebras.flatMap(valor)), 3))
  atributo('aP0', (h) => h.curva.v0.toArray())
  atributo('aP1', (h) => h.curva.v1.toArray())
  atributo('aP2', (h) => h.curva.v2.toArray())
  atributo('aP3', (h) => h.curva.v3.toArray())
  atributo('aColor', (h) => rgb(h.color).toArray())
  atributo('aDatos', (h) => [h.radio, h.fase, h.periodo])
  return g
}

function geometriaHebras(hebras: Hebra[]) {
  const posiciones: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= SEGMENTOS; i++) {
    posiciones.push(i / SEGMENTOS, -1, 0, i / SEGMENTOS, 1, 0)
    if (i < SEGMENTOS) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  return instanciar(posiciones, indices, hebras)
}

export function montarEscena(lienzo: HTMLCanvasElement, contexto: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas: lienzo, context: contexto, alpha: true })
  const escena = new Scene()
  const camara = new PerspectiveCamera(35, 1, 0.1, 40)
  camara.position.z = DISTANCIA
  const haz = new Group()
  escena.add(haz)

  const { tubos, hebras } = crearCable()
  // Sin escritura de profundidad: se pintan de la más lejana a la más cercana.
  hebras.sort((a, b) => a.curva.v3.z - b.curva.v3.z)

  const uniforms = {
    uTiempo: { value: 0 },
    uOleada: { value: 0.2 },
    uPuntero: { value: new Vector3(0, 0, -1) },
    uFuerza: { value: 0 },
    uFoco: { value: DISTANCIA },
    uPixel: { value: 0.001 },
    uLaser: { value: rgb(LASER) },
    uVidrio: { value: rgb(VIDRIO) },
  }

  const geometrias: BufferGeometry[] = []
  const materiales: ShaderMaterial[] = []
  function pieza(geometria: BufferGeometry, material: ShaderMaterial, orden = 0) {
    geometrias.push(geometria)
    materiales.push(material)
    const malla = new Mesh(geometria, material)
    malla.frustumCulled = false
    malla.renderOrder = orden
    haz.add(malla)
    return malla
  }

  function plastico(color: number, tono = 1) {
    return new ShaderMaterial({
      vertexShader: PLASTICO_VERT,
      fragmentShader: PLASTICO_FRAG,
      uniforms: { uColor: { value: rgb(color).multiplyScalar(tono) } },
    })
  }
  function tuboCortado(curva: CubicBezierCurve3, radio: number, color: number, lados: number) {
    pieza(new TubeGeometry(curva, 32, radio, lados), plastico(color))
    const tapa = pieza(new CircleGeometry(radio, lados), plastico(color, 0.62))
    tapa.position.copy(curva.getPoint(1))
    tapa.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), curva.getTangent(1))
  }

  tuboCortado(
    new CubicBezierCurve3(
      new Vector3(1.6, -6, 0),
      new Vector3(0.5, -4, 0),
      new Vector3(0, -2, 0),
      new Vector3(0, 0, 0),
    ),
    RADIO_FUNDA,
    FUNDA,
    48,
  )
  for (const { curva, color } of tubos) tuboCortado(curva, RADIO_TUBO, color, 20)

  function vidrio(vertexShader: string, fragmentShader: string) {
    return new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      // Alfa premultiplicado normal: la suma aditiva se lavaría sobre un fondo claro.
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    })
  }
  pieza(geometriaHebras(hebras), vidrio(HEBRA_VERT, HEBRA_FRAG), 1)
  pieza(
    instanciar([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3], hebras),
    vidrio(PUNTA_VERT, PUNTA_FRAG),
    2,
  )

  const quieto = matchMedia('(prefers-reduced-motion: reduce)')
  let peticion = 0
  let anterior = 0
  let fuerzaDeseada = 0
  const punteroDeseado = new Vector3(0, 0, -1)

  function ajustar() {
    const ancho = lienzo.clientWidth
    const alto = lienzo.clientHeight
    if (!ancho || !alto) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(ancho, alto, false)
    camara.aspect = ancho / alto
    camara.updateProjectionMatrix()
    const medioAlto = DISTANCIA * Math.tan((camara.fov * Math.PI) / 360)
    const medioAncho = medioAlto * camara.aspect
    uniforms.uPixel.value = (2 * medioAlto) / DISTANCIA / alto

    if (camara.aspect > 1) {
      haz.position.set(medioAncho * 0.6, -medioAlto * 0.7, 0)
      haz.rotation.set(0.25, 0, 0.14)
      haz.scale.setScalar(1)
    } else {
      haz.position.set(medioAncho * 0.3, -medioAlto * 0.8, 0)
      haz.rotation.set(0.25, 0, 0.16)
      haz.scale.setScalar(0.54)
    }
    if (quieto.matches) pintarQuieto()
  }

  function pintarQuieto() {
    uniforms.uTiempo.value = INSTANTE_QUIETO
    uniforms.uOleada.value = -100
    uniforms.uFuerza.value = 0
    renderer.render(escena, camara)
  }

  function cuadro(ahora: number) {
    peticion = requestAnimationFrame(cuadro)
    // Tras una pausa (pestaña oculta) el tiempo sigue donde estaba, sin saltos.
    const dt = Math.min((ahora - anterior) / 1000, 0.05)
    anterior = ahora
    uniforms.uTiempo.value += dt
    const k = 1 - Math.exp(-dt * 7)
    uniforms.uPuntero.value.lerp(punteroDeseado, k).normalize()
    uniforms.uFuerza.value += (fuerzaDeseada - uniforms.uFuerza.value) * k
    renderer.render(escena, camara)
  }

  function arrancar() {
    cancelAnimationFrame(peticion)
    if (quieto.matches) return pintarQuieto()
    anterior = performance.now()
    peticion = requestAnimationFrame(cuadro)
  }

  function mover(e: PointerEvent) {
    const r = lienzo.getBoundingClientRect()
    const tan = Math.tan((camara.fov * Math.PI) / 360)
    punteroDeseado
      .set(
        (((e.clientX - r.left) / r.width) * 2 - 1) * tan * camara.aspect,
        (1 - ((e.clientY - r.top) / r.height) * 2) * tan,
        -1,
      )
      .normalize()
    // Si el puntero acaba de entrar, que las hebras se doblen ahí y no a medio camino.
    if (uniforms.uFuerza.value < 0.02) uniforms.uPuntero.value.copy(punteroDeseado)
    fuerzaDeseada = 1
  }
  function soltar(e: PointerEvent) {
    if (e.type !== 'pointerup' || e.pointerType !== 'mouse') fuerzaDeseada = 0
  }
  function pulsar(e: PointerEvent) {
    mover(e)
    if (!quieto.matches) uniforms.uOleada.value = uniforms.uTiempo.value
  }
  function perderContexto() {
    cancelAnimationFrame(peticion)
    lienzo.hidden = true
  }

  const observador = new ResizeObserver(ajustar)
  const control = new AbortController()
  const { signal } = control
  observador.observe(lienzo)
  quieto.addEventListener('change', arrancar, { signal })
  window.addEventListener('pointermove', mover, { signal, passive: true })
  window.addEventListener('pointerdown', pulsar, { signal, passive: true })
  window.addEventListener('pointerup', soltar, { signal })
  window.addEventListener('pointercancel', soltar, { signal })
  document.documentElement.addEventListener('pointerleave', soltar, { signal })
  lienzo.addEventListener('webglcontextlost', perderContexto, { signal })

  ajustar()
  arrancar()

  return () => {
    cancelAnimationFrame(peticion)
    observador.disconnect()
    control.abort()
    geometrias.forEach((g) => g.dispose())
    materiales.forEach((m) => m.dispose())
    renderer.dispose()
  }
}
