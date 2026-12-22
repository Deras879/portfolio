import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Idioma, Texto } from '../idioma.ts'
import { C } from './paleta.ts'
import { crearPantalla, lienzo2D } from './taller.ts'

export const LETRA = '"Anybody Variable"'
const PX = 260

interface Opciones {
  alto: number
  color: string
  canto?: string
  /** Capas que forman el grosor, y cuánto mide. */
  capas?: number
  fondo?: number
  ancho?: 'normal' | 'expanded'
}

/** Texto recortado en el mundo, con grosor. El origen está a la izquierda, a media altura. */
export function crearLetrero(texto: string, padre: Object3D, x: number, y: number, z: number, o: Opciones) {
  const { alto, color, canto = color, capas = 1, fondo = 0, ancho = 'normal' } = o
  const fuente = (g: CanvasRenderingContext2D) => {
    g.font = `900 ${PX}px ${LETRA}`
    g.fontStretch = ancho
  }
  const medir = document.createElement('canvas').getContext('2d')!
  fuente(medir)
  const w = Math.ceil(medir.measureText(texto).width) + 24
  const h = Math.ceil(PX * 1.22)
  const { g, textura } = lienzo2D(w, h)
  fuente(g)
  g.fillStyle = '#fff'
  g.fillText(texto, 12, PX)

  const escala = alto / PX
  const material = (tono: string, alphaToCoverage: boolean) =>
    new MeshStandardMaterial({ map: textura, color: tono, alphaTest: 0.4, alphaToCoverage, roughness: 0.8 })
  const plano = (en: number) => new PlaneGeometry(w * escala, h * escala).translate((w * escala) / 2, 0, en)

  const grupo = new Group()
  const cara = new Mesh(plano(0), material(color, true))
  cara.receiveShadow = true
  grupo.add(cara)
  if (capas > 1) {
    const planos = Array.from({ length: capas - 1 }, (_, i) => plano(-(fondo * (i + 1)) / (capas - 1)))
    // Con bordes suavizados, el canto dejaría ver lo de detrás; con sombra propia, saldría a rayas.
    const lado = new Mesh(mergeGeometries(planos), material(canto, false))
    lado.castShadow = true
    grupo.add(lado)
    planos.forEach((p) => p.dispose())
  }
  grupo.position.set(x, y, z)
  padre.add(grupo)
  return { grupo, ancho: w * escala }
}

/** El mismo letrero en los dos idiomas, centrado en `x`. Devuelve cómo cambiarlo. */
export function letreroBilingue(texto: Texto, padre: Object3D, x: number, y: number, z: number, o: Opciones) {
  const hacer = (t: string) => {
    const l = crearLetrero(t, padre, x, y, z, o)
    l.grupo.position.x = x - l.ancho / 2
    return l.grupo
  }
  const es = hacer(texto.es)
  const en = texto.en === texto.es ? es : hacer(texto.en)
  return (idioma: Idioma) => {
    es.visible = en === es || idioma === 'es'
    en.visible = en === es || idioma === 'en'
  }
}

/** Rótulo electrónico que cambia de texto en marcha. */
export function crearRotulo(w: number, h: number, padre: Object3D, x: number, y: number, z: number) {
  const { g, textura, ancho, alto } = crearPantalla(w, h, 130, padre, x, y, z)
  let actual = ''
  return (texto: string, color: string = C.luz, cuerpo = 0.52) => {
    if (actual === texto + color) return
    actual = texto + color
    g.fillStyle = C.tinta
    g.fillRect(0, 0, ancho, alto)
    g.fillStyle = color
    g.font = `800 ${alto * cuerpo}px ${LETRA}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(texto, ancho / 2, alto * 0.54, ancho * 0.94)
    textura.needsUpdate = true
  }
}
