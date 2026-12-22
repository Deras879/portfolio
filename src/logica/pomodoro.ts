/** El temporizador, sin dibujo ni textos: trabajo, timbre, descanso, timbre y vuelta a empezar. */

export const TRABAJO = 25 * 60
export const DESCANSO = 5 * 60
const TIMBRE = 2.2

export function crearPomodoro() {
  let descanso = false
  let quedan = TRABAJO
  let timbre = 0

  const sonar = () => {
    quedan = 0
    timbre = TIMBRE
    descanso = !descanso
    return descanso ? ('descanso' as const) : ('trabajo' as const)
  }

  return {
    /** Lo que marca el reloj, en segundos enteros. */
    get quedan() {
      return Math.ceil(quedan)
    },
    /** Si toca descansar. Cambia en cuanto suena. */
    get descanso() {
      return descanso
    },
    get suena() {
      return timbre > 0
    },
    saltar: () => (timbre ? null : sonar()),
    /** `dt` es tiempo real, sin recortar: el reloj sigue en hora aunque la pestaña haya estado oculta. */
    avanzar(dt: number): 'descanso' | 'trabajo' | null {
      if (timbre) {
        timbre = Math.max(0, timbre - dt)
        if (!timbre) quedan = descanso ? DESCANSO : TRABAJO
        return null
      }
      quedan -= dt
      return quedan <= 0 ? sonar() : null
    },
  }
}

export type Pomodoro = ReturnType<typeof crearPomodoro>
