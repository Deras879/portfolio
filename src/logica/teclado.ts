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

/** Lo que la tecla pide al personaje, o nada si la tecla es de otro: un botón, un enlace o un atajo. */
export function ordenDe(e: KeyboardEvent): Orden | undefined {
  if (e.ctrlKey || e.metaKey || e.altKey) return undefined
  if (e.target instanceof Element && e.target.closest('a, button, input, select, textarea')) return undefined
  return ordenDeTecla(e.key)
}
