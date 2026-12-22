/** Medidas del mundo. Sin three.js: la interfaz también las usa para saber dónde está cada parada. */

/** Suelo del frontend y del backend. */
export const S1 = -8.7
export const S2 = -17.7
/** Eje del ascensor y altura de la nube. */
export const LX = 48.5
export const CIMA = 13
/** Fondo por el que camina el personaje. */
export const ZP = -1.3

/** Huecos excavados en la tierra: x0, x1, y0, y1. */
export const HUECOS = [
  [28.9, 31.1, -2.2, 0],
  [0, 32, -9, -2.2],
  [0, 2.2, -11.2, -9],
  [0, LX + 1.5, -18, -11.2],
  [LX - 1.5, LX + 1.5, -11.2, 0],
] as const
