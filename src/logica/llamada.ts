/** Una llamada a NeuroLead, sin dibujo ni textos: suena, contesta la IA, busca hueco y agenda. */

export type Fase = 'suena' | 'contesta' | 'busca' | 'agendada'

const GUION: [Fase, number][] = [
  ['suena', 0],
  ['contesta', 1.7],
  ['busca', 4.3],
  ['agendada', 5.7],
]
const FIN = 7.2

export const HUECOS_AGENDA = 12
const OCUPADOS = [0, 2, 5]
/** Orden en que la IA va llenando los huecos libres. */
const LIBRES = [6, 1, 9, 4, 11, 3, 8, 7, 10]

export function crearLlamada() {
  const citas = new Set(OCUPADOS)
  let segundos = -1
  let siguiente = 0
  let hueco: number | null = null

  return {
    citas: citas as ReadonlySet<number>,
    /** Segundos desde que suena; -1 si no hay llamada. */
    get segundos() {
      return segundos
    },
    /** El hueco que se está mirando o el último agendado. */
    get hueco() {
      return hueco
    },
    get fase(): Fase | null {
      return segundos < 0 ? null : (GUION.findLast(([, inicio]) => segundos >= inicio)?.[0] ?? null)
    },
    llamar(): 'llamando' | 'ocupado' | 'completa' {
      if (segundos >= 0) return 'ocupado'
      const libre = LIBRES.find((i) => !citas.has(i))
      if (libre === undefined) return 'completa'
      segundos = 0
      siguiente = 0
      hueco = libre
      return 'llamando'
    },
    avanzar(dt: number): Fase[] {
      if (segundos < 0) return []
      segundos += dt
      const fases: Fase[] = []
      while (siguiente < GUION.length && segundos >= GUION[siguiente][1]) {
        const [fase] = GUION[siguiente++]
        if (fase === 'agendada' && hueco !== null) citas.add(hueco)
        fases.push(fase)
      }
      if (segundos >= FIN) segundos = -1
      return fases
    },
  }
}

export type Llamada = ReturnType<typeof crearLlamada>
