/** La tanda de penaltis, sin dibujo ni textos: con tres goles sale la copa. */

export const GOLES_PARA_COPA = 3
/** Hacia dónde va cada tiro, en metros desde el centro de la portería. */
const LADOS = [-1.45, 1.4, 0.1, -1.3, 1.5]
const GOLPEO = 0.18
const LLEGADA = 0.68
const FIN = 1.5
const FIESTA = 4.2

export type Resultado = { clave: 'gol'; faltan: number } | { clave: 'parada' } | { clave: 'copa' }

export function crearTorneo() {
  let goles = 0
  let tiros = 0
  let segundos = -1
  let fiesta = 0
  let tiro = { lado: 0, vuelo: 0, para: false }

  return {
    get goles() {
      return goles
    },
    get tiros() {
      return tiros
    },
    /** El tiro en marcha: hacia dónde va, hacia dónde se lanza el portero y si la para. */
    get tiro(): Readonly<typeof tiro> {
      return tiro
    },
    /** Segundos desde que se tira; -1 si el balón está en su sitio. */
    get segundos() {
      return segundos
    },
    /** Camino recorrido por el balón, de 0 a 1. */
    get camino() {
      return Math.min(1, Math.max(0, (segundos - GOLPEO) / (LLEGADA - GOLPEO)))
    },
    /** Segundos que le quedan a la celebración. */
    get fiesta() {
      return fiesta
    },
    tirar() {
      if (segundos >= 0) return false
      const lado = LADOS[tiros % LADOS.length]
      const para = tiros % 4 === 2
      tiro = { lado, para, vuelo: para ? lado : -lado * 0.8 }
      segundos = 0
      return true
    },
    avanzar(dt: number): Resultado | null {
      fiesta = Math.max(0, fiesta - dt)
      if (segundos < 0) return null
      const antes = segundos
      segundos += dt
      const llega = antes < LLEGADA && segundos >= LLEGADA
      if (segundos >= FIN) segundos = -1
      if (!llega) return null
      tiros++
      if (tiro.para) return { clave: 'parada' }
      goles++
      const faltan = (GOLES_PARA_COPA - (goles % GOLES_PARA_COPA)) % GOLES_PARA_COPA
      if (faltan) return { clave: 'gol', faltan }
      fiesta = FIESTA
      return { clave: 'copa' }
    },
  }
}

export type Torneo = ReturnType<typeof crearTorneo>
