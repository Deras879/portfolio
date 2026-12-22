import { expect, test } from 'vitest'
import { ordenDe } from './teclado.ts'

function pulsar(key: string, donde: Element = document.body, extra: KeyboardEventInit = {}) {
  let orden: ReturnType<typeof ordenDe>
  const oir = (e: KeyboardEvent) => (orden = ordenDe(e))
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
