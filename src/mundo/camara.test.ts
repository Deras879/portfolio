import { expect, test } from 'vitest'
import { crearCamara } from './camara.ts'
import { ENCUADRES, punto } from './recorrido.ts'

test('abierta en una pestaña de fondo, sin tamaño, la cámara encuadra bien al mostrarse', () => {
  const sinTamano = { ancho: 0, alto: 0, tapado: 0, cabecera: 0 }
  const ventana = { ancho: 1280, alto: 800, tapado: 190, cabecera: 0 }
  const parada = ENCUADRES.findIndex((e) => e.id === 'datos')
  const { t } = ENCUADRES[parada]
  const escena = { dt: 0.05, t, pos: punto(t, { x: 0, y: 0 }), parada, guia: null }

  const normal = crearCamara(false)
  normal.medir(ventana)
  const deFondo = crearCamara(false)
  deFondo.medir(sinTamano)
  deFondo.actualizar(escena)
  deFondo.medir(ventana)
  for (let i = 0; i < 200; i++) {
    normal.actualizar(escena)
    deFondo.actualizar(escena)
  }

  expect(deFondo.camara.aspect).toBeCloseTo(1.6)
  for (const eje of ['x', 'y', 'z'] as const) {
    expect(deFondo.camara.position[eje]).toBeCloseTo(normal.camara.position[eje], 1)
  }
})
