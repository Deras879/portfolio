export type Orden = 'avanza' | 'retrocede' | 'salta'

const TECLAS: Record<string, Orden> = {
  arrowright: 'avanza',
  arrowdown: 'avanza',
  d: 'avanza',
  s: 'avanza',
  arrowleft: 'retrocede',
  arrowup: 'retrocede',
  a: 'retrocede',
  w: 'retrocede',
  ' ': 'salta',
}

export const ordenDeTecla = (tecla: string): Orden | undefined => TECLAS[tecla.toLowerCase()]

const conAtajo = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey

/** Dentro del 602, flechas y Escape sirven también con el foco en un botón: ahí no hacen otra cosa. */
export function ordenDeVisita(e: KeyboardEvent): 'avanza' | 'retrocede' | 'sale' | undefined {
  if (conAtajo(e) || e.repeat) return undefined
  if (e.key === 'Escape') return 'sale'
  const orden = ordenDeTecla(e.key)
  return orden === 'salta' ? undefined : orden
}

/** Lo que la tecla pide al personaje, o nada si la tecla es de otro: un botón, un enlace o un atajo. */
export function ordenDe(e: KeyboardEvent): Orden | undefined {
  if (conAtajo(e)) return undefined
  if (e.target instanceof Element && e.target.closest('a, button, input, select, textarea')) return undefined
  return ordenDeTecla(e.key)
}
