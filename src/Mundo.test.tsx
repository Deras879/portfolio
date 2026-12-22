import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import type { Avisos } from './mundo/mundo.ts'
import { ENCUADRES } from './mundo/recorrido.ts'

const escena = vi.hoisted(() => ({
  avisos: null as unknown as Avisos,
  falla: false,
  mundo: { hacer: vi.fn(), idioma: vi.fn(), tapar: vi.fn(), desmontar: vi.fn() },
}))

// La escena de verdad necesita WebGL: aquí se prueba la interfaz que la rodea.
vi.mock('./mundo/mundo.ts', () => ({
  montarMundo: async (avisos: Avisos) => {
    if (escena.falla) throw new Error('sin escena')
    escena.avisos = avisos
    return escena.mundo
  },
}))

const llegar = (id: string) => act(() => escena.avisos.alLlegar(ENCUADRES.findIndex((e) => e.id === id)))
const abrir = async (idioma: string) => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue([idioma])
  render(<App />)
  await act(() => vi.dynamicImportSettled())
}

beforeEach(() => {
  localStorage.clear()
  location.hash = ''
  escena.falla = false
  vi.clearAllMocks()
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
  const gl = { getExtension: () => null } as unknown as WebGL2RenderingContext
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => gl) as never)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const PARADAS = {
  es: [
    ['inicio', 'Deryam Cárdenas', 'Desarrollador Full Stack · IA aplicada', ['Empezar a bajar'], null],
    ['avaluz', 'AVALUZ', '2023 – 2024', [], null],
    ['henry', 'Henry', '2023 – 2024', [], ['Código', 'https://github.com/Deras879/PI-Countries']],
    ['torre', 'Torre Vigía', null, [], null],
    ['pomodoro', 'Pomodoro', null, [], ['Abrir', 'https://pomodoro-timer-mu-azure.vercel.app']],
    ['gastos', 'Control de gastos', null, ['Registrar un gasto', 'Colarme sin sesión'], ['Código', 'https://github.com/Deras879/ExpenseApp']],
    ['neurolead', 'NeuroLead', 'En Flowintelli', ['Hacer una llamada'], null],
    ['datos', 'Base de datos', null, ['DROP TABLE'], null],
    ['contacto', '¿Hablamos?', null, [], ['Escríbeme', 'mailto:derycard59@gmail.com']],
  ],
  en: [
    ['inicio', 'Deryam Cárdenas', 'Full Stack Developer · Applied AI', ['Start the descent'], null],
    ['avaluz', 'AVALUZ', '2023 – 2024', [], null],
    ['henry', 'Henry', '2023 – 2024', [], ['Code', 'https://github.com/Deras879/PI-Countries']],
    ['torre', 'Torre Vigía', null, [], null],
    ['pomodoro', 'Pomodoro', null, [], ['Open', 'https://pomodoro-timer-mu-azure.vercel.app']],
    ['gastos', 'Expense tracker', null, ['Log an expense', 'Sneak in'], ['Code', 'https://github.com/Deras879/ExpenseApp']],
    ['neurolead', 'NeuroLead', 'At Flowintelli', ['Make a call'], null],
    ['datos', 'Database', null, ['DROP TABLE'], null],
    ['contacto', 'Let’s talk', null, [], ['Write to me', 'mailto:derycard59@gmail.com']],
  ],
} as const

test.each(['es', 'en'] as const)('en %s cada parada enseña su nombre, sus botones y su enlace', async (idioma) => {
  await abrir(idioma)
  for (const [id, nombre, dato, botones, enlace] of PARADAS[idioma]) {
    llegar(id)
    const tarjeta = screen.getByRole('region', { name: nombre })
    expect(tarjeta.querySelector('.dato')?.textContent ?? null).toBe(dato)
    expect(tarjeta.querySelector('.relato')?.textContent).toBeTruthy()
    expect([...tarjeta.querySelectorAll('button')].map((b) => b.textContent)).toEqual(botones)
    const a = tarjeta.querySelector('a')
    expect(a && [a.textContent, a.getAttribute('href')]).toEqual(enlace)
  }
})

test('la primera pantalla no espera a la escena', () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es'])
  render(<App />)
  expect(screen.getByRole('heading', { level: 1, name: 'Deryam Cárdenas' })).toBeDefined()
  expect(screen.getByText('Desarrollador Full Stack · IA aplicada')).toBeDefined()
  expect(screen.getByText('Cargando el mundo 3D…')).toBeDefined()
  expect(screen.getByRole('link', { name: 'Versión en texto' }).getAttribute('href')).toBe('#texto')
})

test('los botones mandan su acción a la escena', async () => {
  await abrir('es')
  for (const [parada, boton, accion] of [
    ['gastos', 'Registrar un gasto', 'registrar'],
    ['gastos', 'Colarme sin sesión', 'colarse'],
    ['neurolead', 'Hacer una llamada', 'llamar'],
    ['datos', 'DROP TABLE', 'borrar'],
  ]) {
    llegar(parada)
    fireEvent.click(screen.getByRole('button', { name: boton }))
    expect(escena.mundo.hacer).toHaveBeenLastCalledWith(accion)
  }
})

test('la narración se oye en su parada, cambia de idioma y se olvida al salir', async () => {
  await abrir('es')
  llegar('gastos')
  act(() => escena.avisos.alNarrar('gastos', { clave: 'sale', categoria: 2 }))
  expect(screen.getByRole('status').textContent).toBe('Sale de la app: POST /transactions, «Café».')
  fireEvent.click(screen.getByRole('button', { name: /^EN/ }))
  expect(screen.getByRole('status').textContent).toBe('It leaves the app: POST /transactions, “Coffee”.')
  expect(escena.mundo.idioma).toHaveBeenLastCalledWith('en')
  act(() => escena.avisos.alNarrar('gastos', { clave: 'listo', gastos: 3 }))
  expect(screen.getByRole('status').textContent).toBe('Done. You have 3 saved expenses.')

  llegar('datos')
  expect(screen.getByRole('status').textContent).toBe('')
  act(() => escena.avisos.alNarrar('gastos', { clave: 'guardado' }))
  expect(screen.getByRole('status').textContent).toBe('')
})

test('el mapa lleva a las nueve paradas y marca la actual', async () => {
  await abrir('es')
  llegar('torre')
  const puntos = [...screen.getByRole('navigation', { name: 'Paradas' }).querySelectorAll('button')]
  expect(puntos).toHaveLength(9)
  expect(puntos.map((b) => b.getAttribute('aria-current')).indexOf('step')).toBe(3)
  fireEvent.click(screen.getByRole('button', { name: 'Ir a NeuroLead' }))
  expect(window.scrollTo).toHaveBeenCalled()
})

test('al abrir la versión en texto se desmonta la escena', async () => {
  await abrir('es')
  act(() => {
    location.hash = '#texto'
    dispatchEvent(new HashChangeEvent('hashchange'))
  })
  expect(escena.mundo.desmontar).toHaveBeenCalledOnce()
  expect(screen.getByRole('region', { name: 'Trayectoria' })).toBeDefined()
  expect(screen.getByRole('link', { name: 'Ver en 3D' }).getAttribute('href')).toBe('#mundo')
})

test.each(['no arranca', 'pierde la tarjeta gráfica'])('si la escena %s, queda la versión en texto', async (caso) => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  escena.falla = caso === 'no arranca'
  await abrir('es')
  if (!escena.falla) act(() => escena.avisos.alPerder())
  expect(screen.getByText(/^El mundo 3D no puede abrirse/)).toBeDefined()
  expect(screen.getByRole('region', { name: 'Proyectos' })).toBeDefined()
})
