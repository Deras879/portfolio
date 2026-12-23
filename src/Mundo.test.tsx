import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import type { Avisos } from './mundo/mundo.ts'
import type { Visita } from './logica/torre.ts'
import { ENCUADRES } from './mundo/recorrido.ts'

const escena = vi.hoisted(() => ({
  avisos: null as unknown as Avisos,
  falla: false,
  mundo: { hacer: vi.fn(), irASala: vi.fn(), idioma: vi.fn(), tapar: vi.fn(), desmontar: vi.fn() },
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

const GITHUB = 'https://github.com/Deras879/'
const LINKEDIN = 'https://www.linkedin.com/in/deryam-arturo-cardenas-due%C3%B1as-829269256'

type Vista = [id: string, nombre: string, dato: string | null, botones: string[], enlaces: [texto: string, url: string][]]

const PARADAS: Record<'es' | 'en', Vista[]> = {
  es: [
    ['inicio', 'Deryam Cárdenas', 'Desarrollador Full Stack · IA aplicada', ['Empezar a bajar'], []],
    ['avaluz', 'AVALUZ', '2023 a 2024', [], []],
    ['henry', 'Henry', '2023 a 2024', ['Cruzar el portal'], [['Countries', `${GITHUB}PI-Countries`], ['Rick and Morty', `${GITHUB}Proyecto-integrador`]]],
    ['torre', 'Torre Vigía', 'React y Three.js', ['Entrar al 602'], []],
    ['torneo', 'Torneo', 'React Native', ['Tirar un penalti'], [['Código', `${GITHUB}UEFA_CL`]]],
    ['inventario', 'Inventario', 'React Native', ['Meter una caja', 'Sacar una'], [['Código', `${GITHUB}Inventory-App`]]],
    ['pomodoro', 'Pomodoro', 'React', ['Saltar al final'], [['Usarlo', 'https://pomodoro-timer-mu-azure.vercel.app'], ['Código', `${GITHUB}Pomodoro-Timer`]]],
    ['gastos', 'Control de gastos', 'React Native y Node.js', ['Registrar un gasto', 'Colarme sin sesión'], [['Código', `${GITHUB}ExpenseApp`]]],
    ['neurolead', 'NeuroLead', 'En Flowintelli', ['Hacer una llamada'], []],
    ['datos', 'Base de datos', 'PostgreSQL', ['DROP TABLE'], []],
    ['contacto', '¿Hablamos?', null, [], [['Escribirme', 'mailto:derycard59@gmail.com'], ['LinkedIn', LINKEDIN]]],
  ],
  en: [
    ['inicio', 'Deryam Cárdenas', 'Full Stack Developer · Applied AI', ['Start the descent'], []],
    ['avaluz', 'AVALUZ', '2023 to 2024', [], []],
    ['henry', 'Henry', '2023 to 2024', ['Step through the portal'], [['Countries', `${GITHUB}PI-Countries`], ['Rick and Morty', `${GITHUB}Proyecto-integrador`]]],
    ['torre', 'Torre Vigía', 'React and Three.js', ['Enter 602'], []],
    ['torneo', 'Tournament', 'React Native', ['Take a penalty'], [['Code', `${GITHUB}UEFA_CL`]]],
    ['inventario', 'Inventory', 'React Native', ['Add a box', 'Take one out'], [['Code', `${GITHUB}Inventory-App`]]],
    ['pomodoro', 'Pomodoro', 'React', ['Skip to the end'], [['Use it', 'https://pomodoro-timer-mu-azure.vercel.app'], ['Code', `${GITHUB}Pomodoro-Timer`]]],
    ['gastos', 'Expense tracker', 'React Native and Node.js', ['Log an expense', 'Sneak in'], [['Code', `${GITHUB}ExpenseApp`]]],
    ['neurolead', 'NeuroLead', 'At Flowintelli', ['Make a call'], []],
    ['datos', 'Database', 'PostgreSQL', ['DROP TABLE'], []],
    ['contacto', 'Let’s talk', null, [], [['Write to me', 'mailto:derycard59@gmail.com'], ['LinkedIn', LINKEDIN]]],
  ],
}

test.each(['es', 'en'] as const)('en %s cada parada enseña su nombre, sus botones y sus enlaces', async (idioma) => {
  await abrir(idioma)
  expect(PARADAS[idioma].map(([id]) => id)).toEqual(ENCUADRES.map((e) => e.id))
  for (const [id, nombre, dato, botones, enlaces] of PARADAS[idioma]) {
    llegar(id)
    const tarjeta = screen.getByRole('region', { name: nombre })
    expect(tarjeta.querySelector('.dato')?.textContent ?? null).toBe(dato)
    expect(tarjeta.querySelector('.relato')?.textContent).toBeTruthy()
    expect([...tarjeta.querySelectorAll('button')].map((b) => b.textContent)).toEqual(botones)
    expect([...tarjeta.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')])).toEqual(enlaces)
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
    ['henry', 'Cruzar el portal', 'cruzar'],
    ['torre', 'Entrar al 602', 'entrar'],
    ['torneo', 'Tirar un penalti', 'tirar'],
    ['inventario', 'Meter una caja', 'meter'],
    ['inventario', 'Sacar una', 'sacar'],
    ['pomodoro', 'Saltar al final', 'terminar'],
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

test('el mapa lleva a las once paradas y marca la actual', async () => {
  await abrir('es')
  llegar('torre')
  const puntos = [...screen.getByRole('navigation', { name: 'Paradas' }).querySelectorAll('button')]
  expect(puntos).toHaveLength(11)
  expect(puntos.map((b) => b.getAttribute('aria-current')).indexOf('step')).toBe(3)
  fireEvent.click(screen.getByRole('button', { name: 'Ir a NeuroLead' }))
  expect(window.scrollTo).toHaveBeenCalled()
})

const visitar = (cambio: Partial<Visita>) =>
  act(() => escena.avisos.alVisitar({ fase: 'dentro', sala: 0, noche: false, reservada: false, recien: false, ...cambio }))
const bloqueada = () => document.documentElement.classList.contains('de-visita')
const botones = () => [...screen.getByRole('region').querySelectorAll('button')].map((b) => b.textContent)

test.each([
  ['es', 'Torre Vigía', ['Salón', 'Cocina', 'Dormitorio'], [
    ['Ir a la cocina', 'Que se haga de noche', 'Salir'],
    ['Ir al dormitorio', 'Que se haga de noche', 'Salir'],
    ['Reservar el 602', 'Que se haga de noche', 'Salir'],
  ], ['Ver mi ventana', 'Que se haga de día', 'Salir']],
  ['en', 'Torre Vigía', ['Living room', 'Kitchen', 'Bedroom'], [
    ['Go to the kitchen', 'Make it night', 'Leave'],
    ['Go to the bedroom', 'Make it night', 'Leave'],
    ['Book 602', 'Make it night', 'Leave'],
  ], ['See my window', 'Make it day', 'Leave']],
])('en %s la visita al 602 dice en qué habitación se está y qué se puede hacer', async (idioma, torre, salas, acciones, alFinal) => {
  await abrir(idioma)
  llegar('torre')
  salas.forEach((nombre, sala) => {
    visitar({ sala })
    expect(screen.getByRole('region', { name: nombre })).toBeDefined()
    // Lo que se lee en voz alta empieza por la habitación, y de noche cuenta otra cosa.
    const deDia = screen.getByRole('status').textContent
    expect(deDia.startsWith(`${nombre}. `)).toBe(true)
    expect(botones()).toEqual(acciones[sala])
    visitar({ sala, noche: true })
    expect(screen.getByRole('status').textContent).not.toBe(deDia)
  })
  visitar({ sala: 2, noche: true, reservada: true, recien: true })
  expect(screen.getByRole('status').textContent).toMatch(/Reservado|Booked/)
  expect(botones()).toEqual(alFinal)
  visitar({ fase: 'fuera', sala: 2, reservada: true })
  expect(screen.getByRole('region', { name: torre })).toBeDefined()
})

test('durante la visita el foco no se pierde, la página no se mueve y el mapa son las habitaciones', async () => {
  await abrir('es')
  llegar('torre')
  screen.getByRole('button', { name: 'Entrar al 602' }).focus()
  visitar({ fase: 'acerca' })
  expect(bloqueada()).toBe(true)
  expect(document.activeElement?.textContent).toBe('Entrar al 602')

  visitar({})
  expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Salón' }))
  expect(screen.getByRole('img', { name: /loft/ })).toBeDefined()
  const siguiente = screen.getByRole('region').querySelector('button')!
  siguiente.focus()
  fireEvent.click(siguiente)
  expect(escena.mundo.hacer).toHaveBeenLastCalledWith('avanzar')
  visitar({ sala: 1 })
  expect(document.activeElement?.textContent).toBe('Ir al dormitorio')

  const habitaciones = [...screen.getByRole('navigation', { name: 'Habitaciones' }).querySelectorAll('button')]
  expect(habitaciones.map((b) => b.getAttribute('aria-current'))).toEqual([null, 'step', null])
  fireEvent.click(habitaciones[2])
  expect(escena.mundo.irASala).toHaveBeenLastCalledWith(2)

  visitar({ fase: 'fuera', sala: 1 })
  expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Torre Vigía' }))
  expect(bloqueada()).toBe(false)
})

test('salir a la versión en texto en plena visita deja la página libre', async () => {
  await abrir('es')
  llegar('torre')
  visitar({})
  act(() => {
    location.hash = '#texto'
    dispatchEvent(new HashChangeEvent('hashchange'))
  })
  expect(bloqueada()).toBe(false)
  expect(screen.getByRole('region', { name: 'Proyectos' })).toBeDefined()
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
