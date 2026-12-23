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
  // jsdom no tiene WebGL: todos estos tests ven la versión en texto.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('sin WebGL aparece la versión en texto, con el nombre, la especialidad y el enlace a GitHub', () => {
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
  expect(screen.getByText(/^El mundo 3D no puede abrirse/)).toBeDefined()
  expect(screen.queryByRole('link', { name: 'Ver en 3D' })).toBeNull()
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
    'Experience',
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
    ['Proyectos propios', 'Torneo', 'App para montar una Champions de FC 26 entre amigos: sorteo, partidos, goleadores y palmarés.', 'React Native · Expo · Zustand'],
    ['Proyectos propios', 'Inventario', 'App de prueba para llevar un almacén con la cámara del móvil: lee el código de barras y suma o resta existencias.', 'React Native · Expo'],
    ['Proyectos propios', 'Control de gastos', 'App móvil para registrar ingresos y gastos, ver en qué se va el dinero y ahorrar por metas. Con servidor y base de datos propios.', 'React Native · Expo · Node.js · PostgreSQL'],
    ['Proyectos propios', 'Pomodoro', 'Temporizador de concentración con tiempos configurables, barra de progreso y sonidos.', 'React · Zustand'],
    ['En Flowintelli', 'NeuroLead', 'Desarrollador principal de una recepcionista de IA que contesta llamadas y agenda citas para negocios de servicios. En uso interno, próxima a lanzarse.', 'React · Node.js · Redis · n8n · Azure'],
    ['Formación en Henry', 'Countries', 'Buscador de países con filtros, orden y registro de actividades turísticas.', 'React · Redux · Express · PostgreSQL'],
    ['Formación en Henry', 'Rick and Morty', 'Buscador de personajes de la serie, con registro de usuarios y favoritos.', 'React · Redux · Express · Sequelize'],
  ],
  en: [
    ['Personal projects', 'Torre Vigía', 'Virtual showroom for a fictional tower: search for an apartment, walk through it in 3D, compare it and simulate the booking.', 'React · TypeScript · Three.js · GSAP'],
    ['Personal projects', 'Tournament', 'An app to run an FC 26 Champions League with friends: draw, matches, top scorers and past winners.', 'React Native · Expo · Zustand'],
    ['Personal projects', 'Inventory', 'A test app that keeps stock with the phone camera: it reads the barcode and adds or subtracts units.', 'React Native · Expo'],
    ['Personal projects', 'Expense tracker', 'Mobile app to log income and expenses, see where the money goes and save towards goals. With its own server and database.', 'React Native · Expo · Node.js · PostgreSQL'],
    ['Personal projects', 'Pomodoro', 'Focus timer with configurable intervals, a progress bar and sounds.', 'React · Zustand'],
    ['At Flowintelli', 'NeuroLead', 'Lead developer of an AI receptionist that answers calls and books appointments for service businesses. In internal use, close to launch.', 'React · Node.js · Redis · n8n · Azure'],
    ['Training at Henry', 'Countries', 'Country explorer with filters, sorting and tourist activity records.', 'React · Redux · Express · PostgreSQL'],
    ['Training at Henry', 'Rick and Morty', 'Character search for the show, with user sign-up and favorites.', 'React · Redux · Express · Sequelize'],
  ],
}

test.each(['es', 'en'] as const)('en %s se ven los ocho proyectos, cada uno en su grupo', (lang) => {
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
  ['es', 'Código', 'Torneo', 'Inventario', 'Control de gastos'],
  ['en', 'Code', 'Tournament', 'Inventory', 'Expense tracker'],
])('en %s cada enlace apunta a su sitio', (lang, codigo, torneo, inventario, gastos) => {
  navegadorEn(lang)
  render(<App />)

  const enlaces = within(screen.getByRole('region', { name: /^Pro/ })).getAllByRole('link')
  expect(enlaces.map((a) => [a.getAttribute('aria-label'), a.getAttribute('href')])).toEqual([
    [`${codigo}: ${torneo}`, 'https://github.com/Deras879/UEFA_CL'],
    [`${codigo}: ${inventario}`, 'https://github.com/Deras879/Inventory-App'],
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

const TRAYECTORIA = {
  es: {
    region: 'Trayectoria',
    etapas: [
      ['Flowintelli', 'mar 2025 – actualidad', 'Desarrollador Full Stack', 'Construyo productos con IA y aplicaciones web y móviles para la empresa y sus clientes, y despliego servicios en Azure.'],
      ['Freelance', 'oct 2025 – abr 2026', 'Desarrollador Full Stack', 'Colaboré en el frontend de un panel web para un cliente: login, administración y paginación del lado del servidor.'],
      ['AVALUZ', 'jun 2023 – oct 2024', 'Técnico de fibra óptica', 'Instalé y mantuve redes de fibra óptica, coordiné un pequeño equipo y atendí a los clientes.'],
    ],
    formacion: ['Formación e idiomas', 'Henry · Desarrollo web Full Stack · jun 2023 – feb 2024', 'Español nativo · Inglés C1 (EF SET)'],
  },
  en: {
    region: 'Experience',
    etapas: [
      ['Flowintelli', 'Mar 2025 – present', 'Full Stack Developer', 'I build AI products and web and mobile apps for the company and its clients, and deploy services on Azure.'],
      ['Freelance', 'Oct 2025 – Apr 2026', 'Full Stack Developer', "Contributed to the front end of a client's web dashboard: login, admin panel and server-side pagination."],
      ['AVALUZ', 'Jun 2023 – Oct 2024', 'Fiber optic technician', 'Installed and maintained fiber optic networks, coordinated a small team and provided customer service.'],
    ],
    formacion: ['Education and languages', 'Henry · Full Stack web development · Jun 2023 – Feb 2024', 'Native Spanish · English C1 (EF SET)'],
  },
}

test.each(['es', 'en'] as const)('en %s la trayectoria cuenta las tres etapas y la formación', (lang) => {
  navegadorEn(lang)
  render(<App />)
  const { region, etapas, formacion } = TRAYECTORIA[lang]

  const seccion = screen.getByRole('region', { name: region })
  const vistas = [...seccion.querySelectorAll('.etapa')].map((etapa) =>
    [...etapa.querySelectorAll('h3, p')].map((e) => e.textContent),
  )
  expect(vistas).toEqual(etapas)
  expect([...seccion.querySelectorAll('.estudios > *')].map((e) => e.textContent)).toEqual(formacion)
})

test.each([
  ['es', 'Contacto', '¿Tienes un proyecto o buscas a alguien para tu equipo? Escríbeme.'],
  ['en', 'Contact', 'Have a project, or looking for someone for your team? Write to me.'],
])('en %s Contacto invita a escribir y enlaza el correo y LinkedIn', (lang, region, invitacion) => {
  navegadorEn(lang)
  render(<App />)

  const contacto = within(screen.getByRole('region', { name: region }))
  expect(contacto.getByText(invitacion)).toBeDefined()
  expect(
    contacto.getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')]),
  ).toEqual([
    ['derycard59@gmail.com', 'mailto:derycard59@gmail.com'],
    [
      'LinkedIn',
      'https://www.linkedin.com/in/deryam-arturo-cardenas-due%C3%B1as-829269256',
    ],
  ])
})

test.each([
  [
    'es',
    ['Frontend', 'Backend', 'Backend', 'Datos', 'Frontend'],
    [/POST \/transactions/, /JWT.*401/, /Express/, /PostgreSQL/, /de vuelta al teléfono/],
    /DROP TABLE.*denegado/,
    ['Suena', 'La IA contesta', 'Busca un hueco', 'Cita agendada'],
    ['602', 'cocina', 'noche', 'ventana'],
  ],
  [
    'en',
    ['Frontend', 'Backend', 'Backend', 'Data', 'Frontend'],
    [/POST \/transactions/, /JWT.*401/, /Express/, /PostgreSQL/, /back to the phone/],
    /DROP TABLE.*denied/,
    ['The business phone', 'The AI picks up', 'It looks for a free slot', 'Appointment booked'],
    ['602', 'kitchen', 'night', 'window'],
  ],
])('en %s la versión en texto cuenta lo que en la escena se juega', (lang, pisos, pasos, drop, llamada, recorrido) => {
  navegadorEn(lang)
  render(<App />)

  const [torre, gastos, neurolead] = screen.getAllByRole('list')
  const viaje = within(gastos).getAllByRole('listitem')
  expect(viaje.map((li) => li.querySelector('.piso')?.textContent)).toEqual(pisos)
  pasos.forEach((paso, i) => expect(viaje[i].textContent).toMatch(paso))
  expect(screen.getByText(drop)).toBeDefined()
  const fases = within(neurolead).getAllByRole('listitem')
  llamada.forEach((fase, i) => expect(fases[i].textContent).toContain(fase))
  const visita = within(torre).getAllByRole('listitem')
  recorrido.forEach((paso, i) => expect(visita[i].textContent).toContain(paso))
})
