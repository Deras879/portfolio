// @vitest-environment node
import { describe, expect, test } from 'vitest'
import { crearLlamada, HUECOS_AGENDA, type Fase } from './llamada.ts'
import { CAJONES, crearPeticiones, MAXIMO_VIAJES, type Peticiones, type Suceso } from './peticiones.ts'

const CUADRO = 1 / 60

/** Avanza como lo haría la escena y devuelve todo lo ocurrido. */
function correr(p: Peticiones, segundos: number, cadaCuadro?: () => void) {
  const sucesos: Suceso[] = []
  for (let s = 0; s < segundos; s += CUADRO) {
    sucesos.push(...p.avanzar(CUADRO).map((a) => a.suceso))
    cadaCuadro?.()
  }
  return sucesos
}

const VIAJE_COMPLETO: Suceso[] = ['sale', 'jwtValido', 'express', 'haciaDatos', 'guardado', 'vuelve', 'listo']

describe('registrar un gasto', () => {
  test('pasa por el control, Express y PostgreSQL, y vuelve a la app', () => {
    const p = crearPeticiones()
    expect(p.enviar(true)).toBe(true)
    expect(correr(p, 12)).toEqual(VIAJE_COMPLETO)
    expect(p.guardados).toBe(1)
    expect(p.sumas).toEqual([1, 0, 0, 0])
    expect(p.viajes).toHaveLength(0)
    expect(p.control).toBe('reposo')
  })

  test('el gasto se guarda antes de que la app lo sepa', () => {
    const p = crearPeticiones()
    p.enviar(true)
    let visto = false
    correr(p, 12, () => {
      if (p.guardados === 1 && p.sumas[0] === 0) visto = true
      expect(p.sumas[0]).toBeLessThanOrEqual(p.guardados)
    })
    expect(visto).toBe(true)
  })

  test('un salto grande de tiempo no se salta ningún paso', () => {
    const p = crearPeticiones()
    p.enviar(true)
    expect(p.avanzar(60).map((a) => a.suceso)).toEqual(VIAJE_COMPLETO)
  })

  test('varios seguidos pasan el control de uno en uno y se guardan todos', () => {
    const p = crearPeticiones()
    for (let i = 0; i < MAXIMO_VIAJES; i++) expect(p.enviar(true)).toBe(true)
    expect(p.enviar(true)).toBe(false)

    correr(p, 25, () => {
      expect(p.viajes.filter((v) => v.paso === 1).length).toBeLessThanOrEqual(1)
    })
    expect(p.guardados).toBe(MAXIMO_VIAJES)
    expect(p.sumas).toEqual([2, 1, 1, 1])
    expect(p.enviar(true)).toBe(true)
  })

  test('con varios en camino solo se narra el último', () => {
    const p = crearPeticiones()
    p.enviar(true)
    p.enviar(true)
    const avisos = p.avanzar(0)
    expect(avisos.map((a) => a.narrar)).toEqual([false, true])
  })

  test('sigue guardando cuando ya no quedan cajones libres', () => {
    const p = crearPeticiones()
    for (let i = 0; i <= CAJONES; i++) {
      p.enviar(true)
      p.avanzar(60)
    }
    expect(p.guardados).toBe(CAJONES + 1)
  })

  test('con «reducir movimiento» cuenta lo mismo, con tiempo para leer cada paso', () => {
    const p = crearPeticiones({ pausado: true })
    p.enviar(true)
    expect(p.viajes[0].pasos.every((paso) => paso.segundos >= 2)).toBe(true)
    expect(correr(p, 20)).toEqual(VIAJE_COMPLETO)
  })
})

describe('entrar sin sesión', () => {
  test('el control lo rechaza y no se guarda nada', () => {
    const p = crearPeticiones()
    p.enviar(false)
    let rechazo = false
    const sucesos = correr(p, 5, () => {
      expect(p.control).not.toBe('valido')
      rechazo ||= p.control === 'rechazo'
    })
    expect(sucesos).toEqual(['sinSesion', 'rechazado'])
    expect(rechazo).toBe(true)
    expect(p.guardados).toBe(0)
    expect(p.sumas).toEqual([0, 0, 0, 0])
  })

  test('la barrera no se abre para él aunque lleguen otros con sesión', () => {
    const p = crearPeticiones()
    p.enviar(true)
    p.enviar(false)
    p.enviar(true)
    correr(p, 20, () => {
      if (p.viajes.some((v) => v.categoria === null && v.paso === 1)) expect(p.control).toBe('rechazo')
    })
    expect(p.guardados).toBe(2)
  })

  test('no gasta el turno de una categoría', () => {
    const p = crearPeticiones()
    p.enviar(false)
    p.enviar(true)
    expect(p.viajes[1].categoria).toBe(0)
  })
})

describe('llamar a NeuroLead', () => {
  const completa = (l: ReturnType<typeof crearLlamada>) => {
    const fases: Fase[] = []
    for (let s = 0; s < 8; s += CUADRO) fases.push(...l.avanzar(CUADRO))
    return fases
  }

  test('suena, contesta la IA, busca hueco y agenda', () => {
    const l = crearLlamada()
    const antes = l.citas.size
    expect(l.llamar()).toBe('llamando')
    expect(completa(l)).toEqual(['suena', 'contesta', 'busca', 'agendada'])
    expect(l.citas.size).toBe(antes + 1)
    expect(l.fase).toBeNull()
  })

  test('mientras hay una llamada no entra otra', () => {
    const l = crearLlamada()
    l.llamar()
    l.avanzar(2)
    expect(l.fase).toBe('contesta')
    expect(l.llamar()).toBe('ocupado')
    expect(l.fase).toBe('contesta')
  })

  test('cada cita ocupa un hueco distinto hasta llenar la agenda', () => {
    const l = crearLlamada()
    while (l.llamar() === 'llamando') completa(l)
    expect(l.citas.size).toBe(HUECOS_AGENDA)
    expect(l.llamar()).toBe('completa')
    expect(l.avanzar(1)).toEqual([])
  })
})
