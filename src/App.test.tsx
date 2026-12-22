import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

const ES = 'Desarrollador Full Stack · IA aplicada'
const EN = 'Full Stack Developer · Applied AI'

function navegadorEn(...idiomas: string[]) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(idiomas)
}

beforeEach(() => {
  localStorage.clear()
  // jsdom no tiene WebGL: todos estos tests ven la portada sin escena.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('sin WebGL se ven el nombre, la especialidad y el enlace a GitHub', () => {
  navegadorEn('es-ES')
  const { container } = render(<App />)

  expect(screen.getByRole('heading', { level: 1, name: 'Deryam Cárdenas' })).toBeDefined()
  expect(screen.getByText(ES)).toBeDefined()
  expect(
    screen.getByText('Aplicaciones web, integración de IA y automatización con n8n'),
  ).toBeDefined()
  expect(screen.getByRole('link', { name: 'GitHub' }).getAttribute('href')).toBe(
    'https://github.com/Deras879',
  )
  expect(screen.getByRole('region', { name: 'Proyectos' })).toBeDefined()
  expect(screen.getByRole('region', { name: 'Contacto' })).toBeDefined()
  expect(container.querySelector('canvas')).toBeNull()
})

test.each([
  [['es-MX', 'en'], ES, 'es'],
  [['en-US', 'es'], EN, 'en'],
  [['fr-FR', 'es'], ES, 'es'],
  [['fr-FR'], EN, 'en'],
])('con el navegador en %j elige el idioma que toca', (idiomas, texto, lang) => {
  navegadorEn(...idiomas)
  render(<App />)

  expect(screen.getByText(texto)).toBeDefined()
  expect(document.documentElement.lang).toBe(lang)
})

test('el selector cambia el idioma y marca el activo', () => {
  navegadorEn('es')
  render(<App />)

  const en = screen.getByRole('button', { name: /^EN/ })
  expect(en.getAttribute('aria-pressed')).toBe('false')
  fireEvent.click(en)

  expect(screen.getByText(EN)).toBeDefined()
  expect(screen.getByText('Web apps, AI integration & n8n automation')).toBeDefined()
  expect(screen.queryByText(ES)).toBeNull()
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
    'Projects',
    'Contact',
  ])
  expect(en.getAttribute('aria-pressed')).toBe('true')
  expect(document.documentElement.lang).toBe('en')
})

test('recuerda la elección al volver, por encima del idioma del navegador', () => {
  navegadorEn('es')
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: /^EN/ }))
  cleanup()

  render(<App />)
  expect(screen.getByText(EN)).toBeDefined()
})

test('funciona aunque el almacenamiento esté bloqueado', () => {
  navegadorEn('es')
  const bloqueado = () => {
    throw new DOMException('bloqueado', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(bloqueado)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(bloqueado)
  render(<App />)

  fireEvent.click(screen.getByRole('button', { name: /^EN/ }))
  expect(screen.getByText(EN)).toBeDefined()
})

const PROYECTOS = {
  es: [
    ['Proyectos propios', 'Torre Vigía', 'Sala de ventas virtual de una torre ficticia: buscas un apartamento, lo recorres en 3D, lo comparas y simulas la reserva.', 'React · TypeScript · Three.js · GSAP'],
    ['Proyectos propios', 'Control de gastos', 'App móvil para registrar ingresos y gastos, ver en qué se va el dinero y ahorrar por metas. Con servidor y base de datos propios.', 'React Native · Expo · Node.js · PostgreSQL'],
    ['Proyectos propios', 'Pomodoro', 'Temporizador de concentración con tiempos configurables, barra de progreso y sonidos.', 'React · Zustand'],
    ['En Flowintelli', 'NeuroLead', 'Desarrollador principal de una recepcionista de IA que contesta llamadas y agenda citas para negocios de servicios. En uso interno, próxima a lanzarse.', 'React · Node.js · Redis · n8n · Azure'],
    ['Formación en Henry', 'Countries', 'Buscador de países con filtros, orden y registro de actividades turísticas.', 'React · Redux · Express · PostgreSQL'],
    ['Formación en Henry', 'Rick and Morty', 'Buscador de personajes de la serie, con registro de usuarios y favoritos.', 'React · Redux · Express · Sequelize'],
  ],
  en: [
    ['Personal projects', 'Torre Vigía', 'Virtual showroom for a fictional tower: search for an apartment, walk through it in 3D, compare it and simulate the booking.', 'React · TypeScript · Three.js · GSAP'],
    ['Personal projects', 'Expense tracker', 'Mobile app to log income and expenses, see where the money goes and save towards goals. With its own server and database.', 'React Native · Expo · Node.js · PostgreSQL'],
    ['Personal projects', 'Pomodoro', 'Focus timer with configurable intervals, a progress bar and sounds.', 'React · Zustand'],
    ['At Flowintelli', 'NeuroLead', 'Lead developer of an AI receptionist that answers calls and books appointments for service businesses. In internal use, close to launch.', 'React · Node.js · Redis · n8n · Azure'],
    ['Training at Henry', 'Countries', 'Country explorer with filters, sorting and tourist activity records.', 'React · Redux · Express · PostgreSQL'],
    ['Training at Henry', 'Rick and Morty', 'Character search for the show, with user sign-up and favorites.', 'React · Redux · Express · Sequelize'],
  ],
}

test.each(['es', 'en'] as const)('en %s se ven los seis proyectos, cada uno en su grupo', (lang) => {
  navegadorEn(lang)
  render(<App />)

  const vistos = screen.getAllByRole('article').map((ficha) => {
    // El título que manda sobre una ficha es el último h3 que la precede.
    const anteriores = screen
      .getAllByRole('heading', { level: 3 })
      .filter((h) => h.compareDocumentPosition(ficha) & Node.DOCUMENT_POSITION_FOLLOWING)
    return [
      anteriores.at(-1)?.textContent,
      within(ficha).getByRole('heading', { level: 4 }).textContent,
      ficha.querySelector('.descripcion')?.textContent,
      ficha.querySelector('.tecnologias')?.textContent,
    ]
  })
  expect(vistos).toEqual(PROYECTOS[lang])
})

test.each([
  ['es', 'Código', 'Control de gastos'],
  ['en', 'Code', 'Expense tracker'],
])('en %s cada enlace apunta a su sitio', (lang, codigo, gastos) => {
  navegadorEn(lang)
  render(<App />)

  const enlaces = within(screen.getByRole('main')).getAllByRole('link')
  expect(enlaces.map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')])).toEqual([
    [`${codigo}: ${gastos}`, 'https://github.com/Deras879/ExpenseApp'],
    ['Demo: Pomodoro', 'https://pomodoro-timer-mu-azure.vercel.app'],
    [`${codigo}: Pomodoro`, 'https://github.com/Deras879/Pomodoro-Timer'],
    [`${codigo}: Countries`, 'https://github.com/Deras879/PI-Countries'],
    [`${codigo}: Rick and Morty`, 'https://github.com/Deras879/Proyecto-integrador'],
  ])
})

test('las imágenes reservan su sitio y tienen texto alternativo en ambos idiomas', () => {
  navegadorEn('es')
  render(<App />)
  const alternativos = () =>
    screen.getAllByRole('img').map((img) => {
      expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)
      expect(Number(img.getAttribute('height'))).toBeGreaterThan(0)
      return img.getAttribute('alt')
    })

  const es = alternativos()
  fireEvent.click(screen.getByRole('button', { name: /^EN/ }))
  const en = alternativos()
  expect(es).toHaveLength(4)
  es.forEach((alt, i) => {
    expect(alt).toBeTruthy()
    expect(en[i]).toBeTruthy()
    expect(en[i]).not.toBe(alt)
  })
})
