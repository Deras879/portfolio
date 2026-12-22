/** La visita al apartamento 602, sin dibujo ni textos: entrar, recorrer, reservar y salir. */

export const SALAS = ['salon', 'cocina', 'dormitorio'] as const
export type Sala = (typeof SALAS)[number]

/** `acerca`: la cámara va hacia la ventana. `cubre` y `sale`: el velo tapa el cambio de lugar. */
export type FaseVisita = 'fuera' | 'acerca' | 'cubre' | 'dentro' | 'sale'

const SEGUNDOS = { acerca: 0.6, cubre: 0.3, sale: 0.3 }

export interface Visita {
  fase: FaseVisita
  sala: number
  noche: boolean
  reservada: boolean
  /** Se acaba de reservar y todavía no se ha hecho nada más. */
  recien: boolean
}

/** Con «reducir movimiento» no hay viaje hasta la ventana ni velo: se entra y se sale de un corte. */
export function crearTorre({ pausado = false } = {}) {
  let visita: Visita = { fase: 'fuera', sala: 0, noche: false, reservada: false, recien: false }
  let resta = 0
  const cambiar = (cambio: Partial<Visita>) => {
    visita = { ...visita, ...cambio }
    return true
  }
  const pasarA = (fase: FaseVisita) => {
    resta = fase === 'fuera' || fase === 'dentro' ? 0 : SEGUNDOS[fase]
    return cambiar({ fase })
  }
  const dentro = () => visita.fase === 'dentro'

  return {
    /** Se sustituye entera en cada cambio: basta comparar para saber si algo es distinto. */
    get visita(): Readonly<Visita> {
      return visita
    },
    entrar() {
      if (visita.fase !== 'fuera') return false
      cambiar({ sala: 0, noche: false, recien: false })
      return pasarA(pausado ? 'dentro' : 'acerca')
    },
    /** Siempre responde: a medio entrar, da media vuelta. */
    salir() {
      if (visita.fase === 'fuera' || visita.fase === 'sale') return false
      return pasarA(dentro() && !pausado ? 'sale' : 'fuera')
    },
    irA(sala: number) {
      if (!dentro() || !(sala in SALAS) || sala === visita.sala) return false
      return cambiar({ sala, recien: false })
    },
    alternarLuz: () => dentro() && cambiar({ noche: !visita.noche, recien: false }),
    reservar: () => dentro() && !visita.reservada && cambiar({ reservada: true, recien: true }),
    avanzar(dt: number) {
      if (!resta) return
      resta = Math.max(0, resta - dt)
      if (resta) return
      if (visita.fase === 'acerca') pasarA('cubre')
      else pasarA(visita.fase === 'cubre' ? 'dentro' : 'fuera')
    },
  }
}

export type Torre = ReturnType<typeof crearTorre>
