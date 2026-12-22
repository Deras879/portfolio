import type { Idioma, Texto } from './idioma.ts'
import type { Suceso } from './logica/peticiones.ts'
import type { Fase } from './logica/llamada.ts'
import type { ParadaId } from './mundo/recorrido.ts'
import { CORREO } from './contacto.ts'

export type Accion = 'registrar' | 'colarse' | 'llamar' | 'borrar'

export interface Parada {
  nombre: Texto
  dato?: Texto
  texto: Texto
  acciones?: { accion: Accion; texto: Texto }[]
  enlace?: { texto: Texto; url: string }
}

const igual = (texto: string): Texto => ({ es: texto, en: texto })
const codigo: Texto = { es: 'Código', en: 'Code' }

export const PARADAS: Record<ParadaId, Parada> = {
  inicio: {
    nombre: igual('Deryam Cárdenas'),
    dato: { es: 'Desarrollador Full Stack · IA aplicada', en: 'Full Stack Developer · Applied AI' },
    texto: {
      es: 'Empecé instalando fibra; ahora construyo lo que viaja por dentro.',
      en: 'I started out installing fiber; now I build what travels through it.',
    },
  },
  avaluz: {
    nombre: igual('AVALUZ'),
    dato: igual('2023 – 2024'),
    texto: {
      es: 'Técnico de fibra óptica. Instalé y mantuve redes, y coordiné un pequeño equipo.',
      en: 'Fiber optic technician. I installed and maintained networks, and coordinated a small team.',
    },
  },
  henry: {
    nombre: igual('Henry'),
    dato: igual('2023 – 2024'),
    texto: {
      es: 'Aquí aprendí desarrollo Full Stack. Countries fue uno de mis proyectos.',
      en: 'This is where I learned Full Stack development. Countries was one of my projects.',
    },
    enlace: { texto: codigo, url: 'https://github.com/Deras879/PI-Countries' },
  },
  torre: {
    nombre: igual('Torre Vigía'),
    texto: {
      es: 'Sala de ventas virtual de una torre ficticia: recorres los apartamentos en 3D. React, TypeScript y Three.js.',
      en: 'Virtual showroom for a fictional tower: you walk through the apartments in 3D. React, TypeScript and Three.js.',
    },
  },
  pomodoro: {
    nombre: igual('Pomodoro'),
    texto: {
      es: 'Temporizador de concentración. El de la pantalla está contando de verdad.',
      en: 'Focus timer. The one on screen is really counting down.',
    },
    enlace: { texto: { es: 'Abrir', en: 'Open' }, url: 'https://pomodoro-timer-mu-azure.vercel.app' },
  },
  gastos: {
    nombre: { es: 'Control de gastos', en: 'Expense tracker' },
    texto: {
      es: 'App móvil con servidor y base de datos propios. Registra un gasto y síguelo por dentro.',
      en: 'Mobile app with its own server and database. Log an expense and follow it inside.',
    },
    acciones: [
      { accion: 'registrar', texto: { es: 'Registrar un gasto', en: 'Log an expense' } },
      { accion: 'colarse', texto: { es: 'Colarme sin sesión', en: 'Sneak in' } },
    ],
    enlace: { texto: codigo, url: 'https://github.com/Deras879/ExpenseApp' },
  },
  neurolead: {
    nombre: igual('NeuroLead'),
    dato: { es: 'En Flowintelli', en: 'At Flowintelli' },
    texto: {
      es: 'Desarrollador principal de una recepcionista de IA que contesta llamadas y agenda citas. Llámala.',
      en: 'Lead developer of an AI receptionist that answers calls and books appointments. Give it a call.',
    },
    acciones: [{ accion: 'llamar', texto: { es: 'Hacer una llamada', en: 'Make a call' } }],
  },
  datos: {
    nombre: { es: 'Base de datos', en: 'Database' },
    texto: {
      es: 'Aquí acaba todo lo que registras. Cada cajón encendido es un gasto tuyo.',
      en: 'Everything you log ends up here. Each lit drawer is one of your expenses.',
    },
    acciones: [{ accion: 'borrar', texto: igual('DROP TABLE') }],
  },
  contacto: {
    nombre: { es: '¿Hablamos?', en: 'Let’s talk' },
    texto: {
      es: '¿Tienes un proyecto o buscas a alguien para tu equipo?',
      en: 'Have a project, or looking for someone for your team?',
    },
    enlace: { texto: { es: 'Escríbeme', en: 'Write to me' }, url: `mailto:${CORREO}` },
  },
}

/** Lo que se cuenta mientras algo ocurre en la escena. */
export type Narracion =
  | { clave: Exclude<Suceso, 'sale' | 'listo'> | Fase | 'completa' | 'denegado' }
  | { clave: 'sale'; categoria: number }
  | { clave: 'listo'; gastos: number }

export const CATEGORIAS: Record<Idioma, readonly string[]> = {
  es: ['Mercado', 'Bus', 'Café', 'Ahorro'],
  en: ['Groceries', 'Bus', 'Coffee', 'Savings'],
}

const FRASES: Record<Exclude<Narracion['clave'], 'sale' | 'listo'>, Texto> = {
  sinSesion: {
    es: 'Una petición sin sesión intenta entrar…',
    en: 'A request with no session tries to get in…',
  },
  rechazado: {
    es: '401: sin sesión no se pasa. La barrera ni se mueve.',
    en: '401: no session, no entry. The barrier won’t budge.',
  },
  jwtValido: {
    es: 'El control comprueba el JWT. Tienes sesión: adelante.',
    en: 'The checkpoint verifies the JWT. You’re signed in: go ahead.',
  },
  express: {
    es: 'Express recibe la petición y prepara la consulta.',
    en: 'Express takes the request and prepares the query.',
  },
  haciaDatos: { es: 'Rumbo a PostgreSQL.', en: 'On its way to PostgreSQL.' },
  guardado: { es: 'Guardado. Un cajón nuevo se enciende.', en: 'Saved. A new drawer lights up.' },
  vuelve: { es: 'Y la respuesta vuelve a tu móvil.', en: 'And the response returns to your phone.' },
  suena: {
    es: 'Riiing. Suena el teléfono del negocio…',
    en: 'Riiing. The business phone is ringing…',
  },
  contesta: {
    es: 'La IA contesta y escucha qué necesita la persona.',
    en: 'The AI picks up and listens to what the caller needs.',
  },
  busca: { es: 'Busca un hueco libre en la agenda.', en: 'It looks for a free slot in the calendar.' },
  agendada: {
    es: 'Cita agendada. Y nadie tuvo que soltar lo que estaba haciendo.',
    en: 'Appointment booked. And nobody had to drop what they were doing.',
  },
  completa: {
    es: 'Agenda completa. Buen día para el negocio.',
    en: 'The calendar is full. A good day for the business.',
  },
  denegado: { es: 'Permiso denegado. Buen intento.', en: 'Permission denied. Nice try.' },
}

export function narrar(n: Narracion, idioma: Idioma): string {
  const es = idioma === 'es'
  if (n.clave === 'sale') {
    const gasto = CATEGORIAS[idioma][n.categoria]
    return es
      ? `Sale de la app: POST /transactions, «${gasto}».`
      : `It leaves the app: POST /transactions, “${gasto}”.`
  }
  if (n.clave === 'listo') {
    if (n.gastos === 1) {
      return es
        ? 'Listo. Llevas 1 gasto guardado. Prueba a mandar varios seguidos.'
        : 'Done. You have 1 saved expense. Try sending several in a row.'
    }
    return es ? `Listo. Llevas ${n.gastos} gastos guardados.` : `Done. You have ${n.gastos} saved expenses.`
  }
  return FRASES[n.clave][idioma]
}

/** Rótulos pintados dentro de la escena. */
export const ROTULOS = {
  frontend: igual('Frontend'),
  backend: igual('Backend'),
  datos: { es: 'Datos', en: 'Data' },
  hablamos: { es: '¿Hablamos?', en: 'Let’s talk' },
  gastos: { es: 'Gastos', en: 'Expenses' },
  registrar: { es: 'Registrar', en: 'Log it' },
  control: { es: 'Control de sesión', en: 'Session check' },
  jwtValido: { es: 'JWT válido', en: 'Valid JWT' },
  rechazado: { es: '401 · Sin sesión', en: '401 · No session' },
  servidor: igual('Node.js · Express'),
  peticion: igual('POST /transactions'),
} satisfies Record<string, Texto>

/** El mismo viaje, contado para la versión en texto. `piso` es dónde ocurre en la escena. */
export const PASOS: Record<'gastos' | 'neurolead', { titulo: Texto; pasos: { piso?: Texto; texto: Texto }[]; nota?: Texto }> = {
  gastos: {
    titulo: { es: 'Qué pasa al registrar un gasto', en: 'What happens when you log an expense' },
    pasos: [
      { piso: ROTULOS.frontend, texto: { es: 'La app envía POST /transactions.', en: 'The app sends POST /transactions.' } },
      {
        piso: ROTULOS.backend,
        texto: {
          es: 'El control de sesión comprueba el JWT. Sin sesión responde 401 y no se pasa.',
          en: 'The session check verifies the JWT. With no session it answers 401 and nothing gets through.',
        },
      },
      { piso: ROTULOS.backend, texto: FRASES.express },
      { piso: ROTULOS.datos, texto: { es: 'PostgreSQL guarda el gasto.', en: 'PostgreSQL saves the expense.' } },
      { piso: ROTULOS.frontend, texto: { es: 'La respuesta vuelve al móvil.', en: 'The response returns to the phone.' } },
    ],
    nota: { es: '¿Y un DROP TABLE? Permiso denegado.', en: 'And a DROP TABLE? Permission denied.' },
  },
  neurolead: {
    titulo: { es: 'Qué pasa cuando alguien llama', en: 'What happens when someone calls' },
    pasos: [
      { texto: { es: 'Suena el teléfono del negocio.', en: 'The business phone rings.' } },
      { texto: FRASES.contesta },
      { texto: FRASES.busca },
      { texto: FRASES.agendada },
    ],
  },
}
