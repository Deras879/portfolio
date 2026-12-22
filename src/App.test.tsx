import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
    screen.getByText('Agentes de voz, asistentes con IA y automatización con n8n'),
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
  expect(screen.getByText('Voice agents, AI assistants & n8n automation')).toBeDefined()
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
