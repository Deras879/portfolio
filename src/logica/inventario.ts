/** El almacén, sin dibujo ni textos: se lee el código de una caja y la cuenta sube o baja. */

export const CUPO = 15
const INICIALES = 7
const LEIDO = 1.05
const FIN = 1.5

export function crearInventario() {
  let existencias = INICIALES
  let segundos = -1
  let lectura = { hueco: 0, cambio: 1 }

  return {
    /** Cajas contadas. Solo cambia cuando el código está leído. */
    get existencias() {
      return existencias
    },
    /** Segundos desde que empieza la lectura; -1 si no hay ninguna. */
    get segundos() {
      return segundos
    },
    /** El hueco que se está leyendo y si la caja entra (1) o sale (-1). */
    get lectura(): Readonly<typeof lectura> {
      return lectura
    },
    mover(cambio: 1 | -1): 'leyendo' | 'ocupado' | 'lleno' | 'vacio' {
      if (segundos >= 0) return 'ocupado'
      if (existencias + cambio > CUPO) return 'lleno'
      if (existencias + cambio < 0) return 'vacio'
      lectura = { cambio, hueco: cambio > 0 ? existencias : existencias - 1 }
      segundos = 0
      return 'leyendo'
    },
    avanzar(dt: number): 'entra' | 'sale' | null {
      if (segundos < 0) return null
      const antes = segundos
      segundos += dt
      const lee = antes < LEIDO && segundos >= LEIDO
      if (segundos >= FIN) segundos = -1
      if (!lee) return null
      existencias += lectura.cambio
      return lectura.cambio > 0 ? 'entra' : 'sale'
    },
  }
}

export type Inventario = ReturnType<typeof crearInventario>
