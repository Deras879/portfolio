/**
 * El viaje de una petición por la app de gastos, sin dibujo ni textos:
 * app → control de sesión → Express → PostgreSQL → app.
 */

export type Estacion = 'app' | 'control' | 'express' | 'salida' | 'base'

export type Suceso =
  | 'sale'
  | 'sinSesion'
  | 'jwtValido'
  | 'rechazado'
  | 'express'
  | 'haciaDatos'
  | 'guardado'
  | 'vuelve'
  | 'listo'

export interface Paso {
  /** Lo que ocurre al empezar el paso. */
  suceso?: Suceso
  segundos: number
  desde: Estacion
  hasta: Estacion
  /** Dentro del servidor o de un cajón, el paquete no se ve. */
  oculto?: boolean
}

export interface Viaje {
  id: number
  /** Categoría del gasto; `null` si intenta entrar sin sesión. */
  categoria: number | null
  /** El primero va más despacio: es el que se sigue con la mirada. */
  primero: boolean
  pasos: Paso[]
  paso: number
  /** Avance dentro del paso, de 0 a 1. */
  avance: number
  /** Cuántos tiene delante esperando en el control. */
  cola: number
}

export interface Aviso {
  suceso: Suceso
  viaje: Viaje
  /** Con varios viajes a la vez solo se cuenta el último; el resto se ve. */
  narrar: boolean
}

export const CATEGORIAS = 4
export const CAJONES = 36
export const MAXIMO_VIAJES = 5
/** Parte del tramo control → Express en la que aún se cruza la barrera. */
const CRUCE = 0.35

function pasosCon(sesion: boolean, primero: boolean): Paso[] {
  if (!sesion) {
    return [
      { suceso: 'sinSesion', segundos: 0.95, desde: 'app', hasta: 'control' },
      { suceso: 'rechazado', segundos: 1, desde: 'control', hasta: 'control' },
      { segundos: 0.7, desde: 'control', hasta: 'app' },
    ]
  }
  const calma = primero ? 1.45 : 1
  return [
    { suceso: 'sale', segundos: 0.85 * calma, desde: 'app', hasta: 'control' },
    { suceso: 'jwtValido', segundos: 0.55 * calma, desde: 'control', hasta: 'control' },
    { segundos: 0.95 * calma, desde: 'control', hasta: 'express' },
    { suceso: 'express', segundos: 0.75 * calma, desde: 'express', hasta: 'salida', oculto: true },
    { suceso: 'haciaDatos', segundos: 1.5, desde: 'salida', hasta: 'base' },
    { suceso: 'guardado', segundos: 0.7 * calma, desde: 'base', hasta: 'base', oculto: true },
    { suceso: 'vuelve', segundos: 1.7, desde: 'base', hasta: 'app' },
  ]
}

/** Con «reducir movimiento» no hay trayecto que mirar: cada parada dura lo que se tarda en leerla. */
const enPausas = (pasos: Paso[]) =>
  pasos.filter((p) => p.suceso).map((p) => ({ ...p, segundos: 2, desde: p.suceso === 'vuelve' ? p.hasta : p.desde }))

export function crearPeticiones({ pausado = false } = {}) {
  const viajes: Viaje[] = []
  const sumas = Array.from({ length: CATEGORIAS }, () => 0)
  let enviadas = 0
  let conSesion = 0
  let guardados = 0

  const enControl = (v: Viaje) => v.paso === 1 || (v.categoria !== null && v.paso === 2 && v.avance < CRUCE)

  /** Hay que esperar si alguien ocupa el control o llegó antes. */
  function esperaA(v: Viaje) {
    return viajes.filter((o) => o !== v && (enControl(o) || (o.id < v.id && o.paso === 0 && o.avance >= 1))).length
  }

  return {
    viajes: viajes as readonly Viaje[],
    /** Gastos confirmados en la app, por categoría. */
    sumas: sumas as readonly number[],
    /** Gastos guardados en la base de datos. */
    get guardados() {
      return guardados
    },
    /** Un gasto nuevo, o un intento sin sesión. Devuelve `false` si ya hay demasiados en camino. */
    enviar(sesion: boolean) {
      if (viajes.length >= MAXIMO_VIAJES) return false
      const primero = !sesion || conSesion === 0
      const pasos = pasosCon(sesion, primero)
      viajes.push({
        id: enviadas++,
        categoria: sesion ? conSesion++ % CATEGORIAS : null,
        primero,
        pasos: pausado ? enPausas(pasos) : pasos,
        paso: -1,
        avance: 1,
        cola: 0,
      })
      return true
    },
    /** El rechazo manda: mientras lo hay, la barrera no se abre para nadie. */
    get control(): 'reposo' | 'valido' | 'rechazo' {
      if (viajes.some((v) => v.categoria === null && v.paso === 1)) return 'rechazo'
      const pasa = (v: Viaje) => v.categoria !== null && (enControl(v) || v.pasos[v.paso]?.suceso === 'vuelve')
      return viajes.some(pasa) ? 'valido' : 'reposo'
    },
    avanzar(dt: number): Aviso[] {
      const avisos: Aviso[] = []
      const avisar = (suceso: Suceso, viaje: Viaje) =>
        avisos.push({ suceso, viaje, narrar: viaje === viajes.at(-1) })

      for (const viaje of [...viajes]) {
        let resto = dt
        while (resto >= 0) {
          if (viaje.avance >= 1) {
            viaje.cola = viaje.paso === 0 ? esperaA(viaje) : 0
            if (viaje.cola) break
            viaje.paso++
            viaje.avance = 0
            const paso = viaje.pasos[viaje.paso]
            if (!paso) {
              if (viaje.categoria !== null) {
                sumas[viaje.categoria]++
                avisar('listo', viaje)
              }
              viajes.splice(viajes.indexOf(viaje), 1)
              break
            }
            if (paso.suceso === 'guardado') guardados++
            if (paso.suceso) avisar(paso.suceso, viaje)
          }
          const { segundos } = viaje.pasos[viaje.paso]
          const falta = (1 - viaje.avance) * segundos
          if (resto < falta) {
            viaje.avance += resto / segundos
            break
          }
          viaje.avance = 1
          resto -= falta
        }
      }
      return avisos
    },
  }
}

export type Peticiones = ReturnType<typeof crearPeticiones>
