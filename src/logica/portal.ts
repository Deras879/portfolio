/** Cruzar el portal, sin dibujo ni textos: se entra, se vuelve encogido y al rato se pasa. */

const DENTRO = 0.85
const VUELTA = 1.5
const FIN = 2.3
const ENCOGIDO = 6
const TAMANO = 0.42

const rampa = (x: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

/** Con «reducir movimiento», el técnico no camina ni crece: aparece ya en cada sitio y tamaño. */
export function crearPortal({ pausado = false } = {}) {
  let segundos = -1
  let encogido = 0

  return {
    get cruzando() {
      return segundos >= 0
    },
    /** Si ya ha salido del portal y camina de vuelta. */
    get vuelve() {
      return segundos >= VUELTA
    },
    /** De 0, en el camino, a 1, dentro del portal. */
    get cerca() {
      if (segundos < 0) return 0
      if (pausado) return segundos < VUELTA ? 1 : 0
      return segundos < VUELTA ? rampa(segundos, 0, 0.7) : 1 - rampa(segundos, VUELTA, 2.2)
    },
    /** Tamaño del técnico respecto al normal. */
    get tamano() {
      if (pausado) return segundos >= 0 && segundos < VUELTA ? 0 : encogido ? TAMANO : 1
      if (segundos < 0) return encogido ? 1 - (1 - TAMANO) * rampa(encogido, 0, 0.5) : 1
      if (segundos < VUELTA) return 1 - rampa(segundos, DENTRO - 0.25, DENTRO)
      return TAMANO * rampa(segundos, VUELTA, VUELTA + 0.3)
    },
    cruzar() {
      if (segundos >= 0 || encogido) return false
      segundos = 0
      return true
    },
    avanzar(dt: number): 'vuelve' | null {
      encogido = Math.max(0, encogido - dt)
      if (segundos < 0) return null
      const antes = segundos
      segundos += dt
      const vuelve = antes < VUELTA && segundos >= VUELTA
      if (vuelve) encogido = ENCOGIDO
      if (segundos >= FIN) segundos = -1
      return vuelve ? 'vuelve' : null
    },
  }
}

export type Portal = ReturnType<typeof crearPortal>
