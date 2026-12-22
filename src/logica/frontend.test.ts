// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { crearInventario, CUPO } from './inventario.ts'
import { crearPomodoro, DESCANSO, TRABAJO } from './pomodoro.ts'
import { crearPortal } from './portal.ts'
import { crearTorneo } from './torneo.ts'
import { crearTorre, SALAS, type FaseVisita } from './torre.ts'

/** Avanza como lo haría la escena y devuelve lo ocurrido. */
function correr<S>(avanzar: (dt: number) => S | null | undefined | void, segundos: number): S[] {
  const sucesos: S[] = []
  for (let i = 0; i < Math.round(segundos * 60); i++) {
    const s = avanzar(1 / 60)
    if (s) sucesos.push(s)
  }
  return sucesos
}

describe('la visita al 602', () => {
  const visitar = (pausado = false) => {
    const torre = crearTorre({ pausado })
    torre.entrar()
    correr(torre.avanzar, 1)
    return torre
  }

  test('se acerca a la ventana, el velo tapa el cambio y se aparece en el salón, de día', () => {
    const torre = crearTorre()
    expect(torre.entrar()).toBe(true)
    const fases: FaseVisita[] = [torre.visita.fase]
    correr(() => {
      torre.avanzar(1 / 60)
      if (torre.visita.fase !== fases.at(-1)) fases.push(torre.visita.fase)
    }, 1)
    expect(fases).toEqual(['acerca', 'cubre', 'dentro'])
    expect(torre.visita).toMatchObject({ sala: 0, noche: false, reservada: false })
  })

  test('de una habitación se pasa a otra, sin salirse por los lados', () => {
    const torre = visitar()
    expect(torre.irA(-1)).toBe(false)
    for (let i = 1; i < SALAS.length; i++) expect(torre.irA(i)).toBe(true)
    expect(torre.irA(SALAS.length)).toBe(false)
    expect(torre.irA(0)).toBe(true)
    expect(torre.visita.sala).toBe(0)
  })

  test('la noche se mantiene de una habitación a otra y no pasa a la visita siguiente', () => {
    const torre = visitar()
    torre.alternarLuz()
    torre.irA(1)
    expect(torre.visita.noche).toBe(true)
    torre.alternarLuz()
    expect(torre.visita.noche).toBe(false)
    torre.alternarLuz()
    torre.salir()
    correr(torre.avanzar, 1)
    torre.entrar()
    correr(torre.avanzar, 1)
    expect(torre.visita).toMatchObject({ fase: 'dentro', sala: 0, noche: false })
  })

  test('la reserva se hace una vez y sigue hecha al salir y al volver', () => {
    const torre = visitar()
    expect(torre.reservar()).toBe(true)
    expect(torre.reservar()).toBe(false)
    expect(torre.visita.recien).toBe(true)
    torre.alternarLuz()
    expect(torre.visita.recien).toBe(false)
    torre.salir()
    correr(torre.avanzar, 1)
    expect(torre.visita).toMatchObject({ fase: 'fuera', reservada: true })
    torre.entrar()
    expect(torre.visita.reservada).toBe(true)
  })

  test.each([0, 0.3, 0.7, 1, 3])('se puede salir a los %s s de entrar', (segundos) => {
    const torre = crearTorre()
    torre.entrar()
    correr(torre.avanzar, segundos)
    expect(torre.salir()).toBe(true)
    correr(torre.avanzar, 0.5)
    expect(torre.visita.fase).toBe('fuera')
  })

  test('desde fuera no se toca nada de dentro', () => {
    const torre = crearTorre()
    expect([torre.salir(), torre.irA(1), torre.alternarLuz(), torre.reservar()]).toEqual([false, false, false, false])
  })

  test('con «reducir movimiento» se entra y se sale de un corte', () => {
    const torre = crearTorre({ pausado: true })
    torre.entrar()
    expect(torre.visita.fase).toBe('dentro')
    torre.salir()
    expect(torre.visita.fase).toBe('fuera')
  })
})

describe('el torneo', () => {
  const tanda = (n: number) => {
    const torneo = crearTorneo()
    return { torneo, resultados: Array.from({ length: n }, () => (torneo.tirar(), correr(torneo.avanzar, 2))).flat() }
  }

  test('gol, gol, parada y, con el tercer gol, la copa', () => {
    const { torneo, resultados } = tanda(4)
    expect(resultados).toEqual([
      { clave: 'gol', faltan: 2 },
      { clave: 'gol', faltan: 1 },
      { clave: 'parada' },
      { clave: 'copa' },
    ])
    expect([torneo.goles, torneo.tiros]).toEqual([3, 4])
    expect(torneo.fiesta).toBeGreaterThan(0)
    correr(torneo.avanzar, 5)
    expect(torneo.fiesta).toBe(0)
  })

  test('después de la copa hacen falta otros tres', () => {
    const { resultados } = tanda(12)
    expect(resultados.filter((r) => r.clave === 'copa')).toHaveLength(3)
  })

  test('hasta que el balón no vuelve no se tira otra vez', () => {
    const torneo = crearTorneo()
    expect([torneo.tirar(), torneo.tirar()]).toEqual([true, false])
    torneo.avanzar(1)
    expect(torneo.tirar()).toBe(false)
    torneo.avanzar(1)
    expect(torneo.tirar()).toBe(true)
  })

  test('el portero solo acierta el lado cuando la para', () => {
    const torneo = crearTorneo()
    for (let i = 0; i < 20; i++) {
      torneo.tirar()
      const { lado, vuelo, para } = torneo.tiro
      expect(lado === vuelo).toBe(para)
      torneo.avanzar(2)
    }
  })
})

describe('el inventario', () => {
  test('la cuenta cambia al leer el código, no al pulsar', () => {
    const almacen = crearInventario()
    expect(almacen.mover(1)).toBe('leyendo')
    correr(almacen.avanzar, 0.9)
    expect(almacen.existencias).toBe(7)
    expect(correr(almacen.avanzar, 1)).toEqual(['entra'])
    expect(almacen.existencias).toBe(8)
    almacen.mover(-1)
    expect(correr(almacen.avanzar, 2)).toEqual(['sale'])
    expect(almacen.existencias).toBe(7)
  })

  test('entra en el primer hueco libre y sale la última', () => {
    const almacen = crearInventario()
    almacen.mover(1)
    expect(almacen.lectura.hueco).toBe(7)
    almacen.avanzar(2)
    almacen.mover(-1)
    expect(almacen.lectura.hueco).toBe(7)
  })

  test('lee de una en una', () => {
    const almacen = crearInventario()
    almacen.mover(1)
    expect(almacen.mover(1)).toBe('ocupado')
  })

  test.each([
    [1, CUPO, 'lleno'],
    [-1, 0, 'vacio'],
  ] as const)('de %s en %s se detiene en %s', (cambio, tope, aviso) => {
    const almacen = crearInventario()
    while (almacen.mover(cambio) === 'leyendo') almacen.avanzar(2)
    expect(almacen.existencias).toBe(tope)
    expect(almacen.mover(cambio)).toBe(aviso)
  })
})

describe('el Pomodoro', () => {
  test('cuenta tiempo real, también a saltos', () => {
    const reloj = crearPomodoro()
    reloj.avanzar(90)
    expect(reloj.quedan).toBe(TRABAJO - 90)
    expect(reloj.descanso).toBe(false)
  })

  test('al saltar suena a cero, empieza el descanso y luego vuelve el trabajo', () => {
    const reloj = crearPomodoro()
    expect(reloj.saltar()).toBe('descanso')
    expect([reloj.suena, reloj.quedan]).toEqual([true, 0])
    expect(reloj.saltar()).toBeNull()
    reloj.avanzar(3)
    expect([reloj.suena, reloj.quedan]).toEqual([false, DESCANSO])
    expect(reloj.saltar()).toBe('trabajo')
    reloj.avanzar(3)
    expect(reloj.quedan).toBe(TRABAJO)
  })

  test('si nadie lo salta, también suena al acabar', () => {
    const reloj = crearPomodoro()
    expect(reloj.avanzar(TRABAJO)).toBe('descanso')
    expect(reloj.suena).toBe(true)
  })
})

describe('el portal', () => {
  test.each([false, true])('se vuelve encogido y al rato se pasa (con cortes: %s)', (pausado) => {
    const portal = crearPortal({ pausado })
    expect(portal.tamano).toBe(1)
    portal.cruzar()
    portal.avanzar(1)
    expect(portal.tamano).toBe(0)
    expect(portal.avanzar(1)).toBe('vuelve')
    portal.avanzar(1)
    expect(portal.cruzando).toBe(false)
    expect(portal.tamano).toBeCloseTo(0.42)
    expect(portal.cruzar()).toBe(false)
    portal.avanzar(5)
    expect(portal.tamano).toBe(1)
    expect(portal.cruzar()).toBe(true)
  })

  test('con «reducir movimiento» no hay tamaños ni sitios intermedios', () => {
    const portal = crearPortal({ pausado: true })
    portal.cruzar()
    const vistos = new Set<string>()
    correr(() => {
      portal.avanzar(1 / 60)
      vistos.add(`${portal.cerca} ${portal.tamano}`)
    }, 9)
    expect([...vistos]).toEqual(['1 0', '0 0.42', '0 1'])
  })
})
