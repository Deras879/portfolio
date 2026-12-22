import { expect, test } from 'vitest'
import { CIMA, S1, S2 } from './plano.ts'
import { ENCUADRES, paradaEn, punto } from './recorrido.ts'

test('las paradas van en orden, de la calle a la nube', () => {
  expect(ENCUADRES.map((e) => e.id)).toEqual([
    'inicio', 'avaluz', 'henry', 'torre', 'torneo', 'inventario', 'pomodoro', 'gastos', 'neurolead', 'datos', 'contacto',
  ])
  const ts = ENCUADRES.map((e) => e.t)
  expect(ts).toEqual([...ts].sort((a, b) => a - b))
  expect([ts[0], ts.at(-1)]).toEqual([0, 1])
})

test('cada parada está en su piso y es la activa cuando se llega', () => {
  const pisos = [0, 0, S1, S1, S1, S1, S1, S2, S2, S2, CIMA]
  ENCUADRES.forEach((e, i) => {
    expect(punto(e.t, { x: 0, y: 0 }).y).toBeCloseTo(pisos[i], 0)
    expect(paradaEn(e.t)).toBe(i)
  })
})
