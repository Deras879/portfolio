import { expect, test } from 'vitest'
import { ordenDe, ordenDeVisita } from './teclado.ts'

function pulsar(key: string, donde: Element = document.body, extra: KeyboardEventInit = {}, leer: (e: KeyboardEvent) => string | undefined = ordenDe) {
  let orden: string | undefined
  const oir = (e: KeyboardEvent) => (orden = leer(e))
  document.body.append(donde === document.body ? '' : donde)
  addEventListener('keydown', oir)
  donde.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra }))
  removeEventListener('keydown', oir)
  return orden
}

test.each([
  ['ArrowDown', 'avanza'],
  ['ArrowRight', 'avanza'],
  ['s', 'avanza'],
  ['D', 'avanza'],
  ['ArrowUp', 'retrocede'],
  ['ArrowLeft', 'retrocede'],
  ['w', 'retrocede'],
  ['a', 'retrocede'],
  [' ', 'salta'],
  ['Enter', undefined],
  ['Tab', undefined],
])('%j → %s', (tecla, orden) => {
  expect(pulsar(tecla)).toBe(orden)
})

test('no roba teclas a un botón ni a un enlace', () => {
  for (const etiqueta of ['button', 'a']) {
    const control = document.createElement(etiqueta)
    expect(pulsar(' ', control)).toBeUndefined()
    expect(pulsar('ArrowDown', control)).toBeUndefined()
  }
})

test('deja pasar los atajos del navegador', () => {
  expect(pulsar('s', document.body, { ctrlKey: true })).toBeUndefined()
  expect(pulsar('ArrowLeft', document.body, { altKey: true })).toBeUndefined()
  expect(pulsar('d', document.body, { metaKey: true })).toBeUndefined()
})

test('dentro del 602 las flechas y Escape mandan también con el foco en un botón', () => {
  const boton = document.createElement('button')
  const visita = (tecla: string, extra?: KeyboardEventInit) => pulsar(tecla, boton, extra, ordenDeVisita)
  expect(visita('ArrowRight')).toBe('avanza')
  expect(visita('ArrowLeft')).toBe('retrocede')
  expect(visita('Escape')).toBe('sale')
  // Espacio y Enter siguen pulsando el botón, y mantener la flecha no cruza el piso entero.
  expect(visita(' ')).toBeUndefined()
  expect(visita('Enter')).toBeUndefined()
  expect(visita('ArrowRight', { repeat: true })).toBeUndefined()
  expect(visita('ArrowLeft', { altKey: true })).toBeUndefined()
})
