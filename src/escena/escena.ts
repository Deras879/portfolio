import {
  CircleGeometry,
  CustomBlending,
  DataTexture,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Float32BufferAttribute,
  FloatType,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three'
import { crearCable, DISTANCIA, type Caja, type Hebra, type Plano } from './cable.ts'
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
/** Instante elegido para la imagen quieta de "reducir movimiento". */
const INSTANTE_QUIETO = 21.4

function rgb(hex: number) {
  return new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255)
}

/** Una cinta (o un cuadrado) por hebra; el sombreador le da forma. */
function instanciar(posiciones: number[], indices: number[], hebras: Hebra[]) {
  const g = new InstancedBufferGeometry()
  g.instanceCount = hebras.length
  g.setAttribute('position', new Float32BufferAttribute(posiciones, 3))
  g.setIndex(indices)
  const atributo = (nombre: string, tamano: number, valor: (h: Hebra) => number[]) =>
    g.setAttribute(
      nombre,
      new InstancedBufferAttribute(new Float32Array(hebras.flatMap(valor)), tamano),
    )
  atributo('aColor', 3, (h) => rgb(h.color).toArray())
  atributo('aDatos', 4, (h) => [h.radio, h.fase, h.separacion, h.destino ? 1 : 0])
  return g
}

function geometriaHebras(hebras: Hebra[], puntos: number) {
  const posiciones: number[] = []
  const indices: number[] = []
  for (let i = 0; i < puntos; i++) {
    posiciones.push(i, -1, 0, i, 1, 0)
    if (i < puntos - 1) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  return instanciar(posiciones, indices, hebras)
}

function texturaCaminos(hebras: Hebra[], puntos: number) {
  const datos = new Float32Array(hebras.length * puntos * 4)
  hebras.forEach((h, fila) =>
    h.puntos.forEach((p, i) =>
      datos.set([p.x, p.y, p.z, (h.largo * i) / (puntos - 1)], (fila * puntos + i) * 4),
    ),
  )
  const textura = new DataTexture(datos, puntos, hebras.length, RGBAFormat, FloatType)
  textura.needsUpdate = true
  return textura
}

/** Mide la página; todo lo que la fibra recorre sale de aquí. */
function medir(pagina: HTMLElement): Plano {
  const origen = pagina.getBoundingClientRect()
  const cajas = (nombre: string): Caja[] =>
    [...pagina.querySelectorAll(`[data-fibra~="${nombre}"]`)]
      .map((e) => e.getBoundingClientRect())
      // Lo que esta pantalla no muestra no mide nada.
      .filter((r) => r.width > 0)
      .map((r) => ({
        izq: r.left - origen.left,
        der: r.right - origen.left,
        arriba: r.top - origen.top,
        abajo: r.bottom - origen.top,
      }))
  const caja = (nombre: string) => cajas(nombre)[0]
  const portada = caja('portada')
  const textos = caja('textos')
  const ancho = origen.width
  return {
    ancho,
    unidad: Math.max(66, Math.min(ancho / 10, (portada.abajo - portada.arriba) / 6.3)),
    margen: textos.izq,
    portada,
    textos,
    nombre: caja('nombre'),
    tituloProyectos: caja('tituloProyectos'),
    contacto: caja('contacto'),
    carriles: cajas('carril'),
    origen: caja('origen'),
    destinos: cajas('destino'),
    obstaculos: cajas('obstaculo'),
  }
}

export function montarEscena(
  lienzo: HTMLCanvasElement,
  contexto: WebGL2RenderingContext,
  pagina: HTMLElement,
) {
  const renderer = new WebGLRenderer({ canvas: lienzo, context: contexto, alpha: true })
  const escena = new Scene()
  const camara = new PerspectiveCamera(35, 1, 0.1, 40)
  camara.position.z = DISTANCIA

  const uniforms = {
    uTiempo: { value: 0 },
    uOleada: { value: 0.2 },
    uPuntero: { value: new Vector3(0, 0, -1) },
    uFuerza: { value: 0 },
    uFoco: { value: DISTANCIA },
    uPixel: { value: 0.001 },
    uCaminos: { value: null as DataTexture | null },
    uParalaje: { value: 1 },
    uMedioAlto: { value: 1 },
    uOrigen: { value: 0 },
    uLlegada: { value: 0 },
    uFunda: { value: new Vector2(1e6, 1e6) },
    uLaser: { value: rgb(LASER) },
    uVidrio: { value: rgb(VIDRIO) },
  }

  function pieza(geometria: BufferGeometry, material: ShaderMaterial, orden = 0) {
    const malla = new Mesh(geometria, material)
    malla.frustumCulled = false
    malla.renderOrder = orden
    escena.add(malla)
    return malla
  }

  function plastico(color: number, tono = 1) {
    return new ShaderMaterial({
      vertexShader: PLASTICO_VERT,
      fragmentShader: PLASTICO_FRAG,
      uniforms: {
        uColor: { value: rgb(color).multiplyScalar(tono) },
        uParalaje: uniforms.uParalaje,
        uFoco: uniforms.uFoco,
      },
    })
  }

  function vidrio(vertexShader: string, fragmentShader: string, puntos: number) {
    return new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines: { PUNTOS: puntos },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      // Alfa premultiplicado normal: la suma aditiva se lavaría sobre un fondo claro.
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    })
  }

  function vaciar() {
    for (const malla of [...escena.children] as Mesh<BufferGeometry, ShaderMaterial>[]) {
      escena.remove(malla)
      malla.geometry.dispose()
      malla.material.dispose()
    }
    uniforms.uCaminos.value?.dispose()
  }

  let plano: Plano
  let huella = ''

  /** Traza el cable entero para la página tal como está ahora. */
  function trazar() {
    plano = medir(pagina)
    const nueva = JSON.stringify(plano)
    if (nueva === huella) return
    huella = nueva
    vaciar()

    const { tubos, hebras, puntos, funda } = crearCable(plano)
    if (funda) uniforms.uFunda.value.set(funda.arriba, funda.abajo)
    for (const { curva, radio, color } of tubos) {
      const lados = radio > 0.2 ? 48 : 20
      pieza(new TubeGeometry(curva, 48, radio, lados), plastico(color))
      for (const extremo of [0, 1]) {
        const tapa = pieza(new CircleGeometry(radio, lados), plastico(color, 0.62))
        tapa.position.copy(curva.getPoint(extremo))
        const haciaFuera = curva.getTangent(extremo).multiplyScalar(extremo * 2 - 1)
        tapa.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), haciaFuera)
      }
    }

    // Sin escritura de profundidad: se pintan de la más lejana a la más cercana.
    const fondo = (h: Hebra) => h.puntos[puntos - 1].z
    hebras.sort((a, b) => fondo(a) - fondo(b))
    uniforms.uCaminos.value = texturaCaminos(hebras, puntos)
    pieza(geometriaHebras(hebras, puntos), vidrio(HEBRA_VERT, HEBRA_FRAG, puntos), 1)
    pieza(
      instanciar([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3], hebras),
      vidrio(PUNTA_VERT, PUNTA_FRAG, puntos),
      2,
    )
  }

  const quieto = matchMedia('(prefers-reduced-motion: reduce)')
  let peticion = 0
  let anterior = 0
  let fuerzaDeseada = 0
  const punteroDeseado = new Vector3(0, 0, -1)

  function ajustar() {
    trazar()
    const ancho = lienzo.clientWidth
    const alto = lienzo.clientHeight
    renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1), 2))
    renderer.setSize(ancho, alto, false)
    const { unidad } = plano
    camara.aspect = ancho / alto
    camara.fov = (Math.atan(alto / unidad / 2 / DISTANCIA) * 360) / Math.PI
    camara.updateProjectionMatrix()
    uniforms.uPixel.value = 1 / unidad / DISTANCIA
    uniforms.uMedioAlto.value = innerHeight / 2 / unidad
    if (quieto.matches) pintarQuieto()
  }

  /**
   * El lienzo está fijo a la ventana y es la cámara la que baja por la página. Así no hay
   * borde que pueda asomar en un salto rápido (tecla Fin, rueda a fondo), cuando el
   * navegador desplaza la página antes de que este código se entere.
   */
  function pintar() {
    const { top, bottom } = pagina.getBoundingClientRect()
    const altura = -top
    // Las luces de más abajo no suben lo bastante para encenderse solas.
    const resta = (bottom - innerHeight) / innerHeight
    uniforms.uLlegada.value = Math.min(1, Math.max(0, 1 - resta / 0.3))
    camara.position.y = -(altura + lienzo.clientHeight / 2) / plano.unidad
    renderer.render(escena, camara)
  }

  function pintarQuieto() {
    uniforms.uTiempo.value = INSTANTE_QUIETO
    uniforms.uOleada.value = -100
    uniforms.uFuerza.value = 0
    uniforms.uParalaje.value = 0
    pintar()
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
    pintar()
  }

  function arrancar() {
    cancelAnimationFrame(peticion)
    if (quieto.matches) return pintarQuieto()
    uniforms.uParalaje.value = 1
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
    if (quieto.matches) return
    uniforms.uOleada.value = uniforms.uTiempo.value
    uniforms.uOrigen.value = -scrollY / plano.unidad
  }
  function perderContexto() {
    cancelAnimationFrame(peticion)
    lienzo.hidden = true
  }

  const observador = new ResizeObserver(ajustar)
  const control = new AbortController()
  const { signal } = control
  observador.observe(lienzo)
  // Si la página crece o encoge, lo de debajo se mueve aunque mida lo mismo.
  observador.observe(pagina)
  // Los títulos cambian de tamaño con el idioma y al cargar la fuente.
  pagina.querySelectorAll('[data-fibra]').forEach((e) => observador.observe(e))
  window.addEventListener('scroll', () => quieto.matches && pintar(), { signal, passive: true })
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
    vaciar()
    renderer.dispose()
  }
}
