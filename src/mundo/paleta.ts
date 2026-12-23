export const C = {
  cielo: ['#e8503a', '#ff8a4a', '#ffc766'],
  sol: '#fff0b8',
  lejos: '#c94a45',
  medio: '#8f2f4d',
  pasto: '#2f7d5b',
  palma: '#20654d',
  tierra: ['#4a1d46', '#40183f', '#361338', '#2c0f30'],
  piedra: '#6b3160',
  crema: '#fff1d6',
  rojo: '#d9342b',
  amarillo: '#ffcb1f',
  ambar: '#ffb13d',
  tinta: '#1d0b22',
  front: '#19a7a0',
  back: '#e0672f',
  datos: '#2f55c8',
  luz: '#ffe08a',
  verde: '#7dff9a',
  menta: '#4fd0c4',
  cesped: '#3f9b52',
  arbusto: '#2c7440',
  alerta: '#ff4a3d',
  pantalla: '#58e0d2',
  apagado: '#3a2740',
} as const

/** Un color por categoría de gasto. */
export const TONOS_GASTO = [C.rojo, C.front, '#e0a400', C.datos] as const
