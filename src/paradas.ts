import { CORREO, LINKEDIN } from './contacto.ts'
import type { Idioma, Texto } from './idioma.ts'
import type { Fase } from './logica/llamada.ts'
import type { Suceso } from './logica/peticiones.ts'
import type { Resultado } from './logica/torneo.ts'
import { SALAS, type Sala, type Visita } from './logica/torre.ts'
import type { ParadaId } from './mundo/recorrido.ts'

export type Accion =
  | 'registrar'
  | 'colarse'
  | 'llamar'
  | 'borrar'
  | 'girar'
  | 'cruzar'
  | 'tirar'
  | 'meter'
  | 'sacar'
  | 'terminar'
  | 'entrar'
  | 'avanzar'
  | 'luz'
  | 'reservar'
  | 'salir'

export interface Boton {
  accion: Accion
  texto: Texto
}

export interface Parada {
  nombre: Texto
  dato?: Texto
  texto: Texto
  acciones?: Boton[]
  enlaces?: { texto: Texto; url: string }[]
}

const igual = (texto: string): Texto => ({ es: texto, en: texto })
const codigo: Texto = { es: 'Código', en: 'Code' }
const GITHUB = 'https://github.com/Deras879/'

export const PARADAS: Record<ParadaId, Parada> = {
  inicio: {
    nombre: igual('Deryam Cárdenas'),
    dato: { es: 'Desarrollador Full Stack · IA aplicada', en: 'Full Stack Developer · Applied AI' },
    texto: {
      es: 'Antes instalaba fibra óptica; hoy construyo lo que viaja por ella.',
      en: 'I used to install fiber; today I build what travels through it.',
    },
  },
  avaluz: {
    nombre: igual('AVALUZ'),
    dato: { es: '2023 a 2024', en: '2023 to 2024' },
    texto: {
      es: 'Instalaba y reparaba redes de fibra en Restrepo, Meta, y coordinaba un equipo pequeño. De ahí viene el casco.',
      en: 'I installed and repaired fiber networks in Restrepo, Colombia, and coordinated a small team. That’s where the helmet comes from.',
    },
  },
  henry: {
    nombre: igual('Henry'),
    dato: { es: '2023 a 2024', en: '2023 to 2024' },
    texto: {
      es: 'El bootcamp donde me formé como desarrollador. De ahí salieron un buscador de países y otro de personajes de Rick and Morty.',
      en: 'The bootcamp where I trained as a developer. I built a country search there, and another for Rick and Morty characters.',
    },
    acciones: [{ accion: 'cruzar', texto: { es: 'Cruzar el portal', en: 'Step through the portal' } }],
    enlaces: [
      { texto: igual('Countries'), url: `${GITHUB}PI-Countries` },
      { texto: igual('Rick and Morty'), url: `${GITHUB}Proyecto-integrador` },
    ],
  },
  torre: {
    nombre: igual('Torre Vigía'),
    dato: { es: 'React y Three.js', en: 'React and Three.js' },
    texto: {
      es: 'El edificio es inventado, pero los apartamentos se visitan. El 602 está libre: pasa.',
      en: 'The building is made up, but you can visit the apartments. 602 is free: come in.',
    },
    acciones: [{ accion: 'entrar', texto: { es: 'Entrar al 602', en: 'Enter 602' } }],
  },
  torneo: {
    nombre: { es: 'Torneo', en: 'Tournament' },
    dato: igual('React Native'),
    texto: {
      es: 'App para montar una Champions de FC 26 entre amigos: sorteo, partidos, goleadores y palmarés.',
      en: 'An app to run an FC 26 Champions League with friends: draw, matches, top scorers and past winners.',
    },
    acciones: [{ accion: 'tirar', texto: { es: 'Tirar un penalti', en: 'Take a penalty' } }],
    enlaces: [{ texto: codigo, url: `${GITHUB}UEFA_CL` }],
  },
  inventario: {
    nombre: { es: 'Inventario', en: 'Inventory' },
    dato: igual('React Native'),
    texto: {
      es: 'App de prueba para llevar un almacén con la cámara: lee el código de barras y suma o resta.',
      en: 'A test app that keeps stock with the camera: it reads the barcode and adds or subtracts.',
    },
    acciones: [
      { accion: 'meter', texto: { es: 'Meter una caja', en: 'Add a box' } },
      { accion: 'sacar', texto: { es: 'Sacar una', en: 'Take one out' } },
    ],
    enlaces: [{ texto: codigo, url: `${GITHUB}Inventory-App` }],
  },
  pomodoro: {
    nombre: igual('Pomodoro'),
    dato: igual('React'),
    texto: {
      es: '25 minutos de trabajo y 5 de descanso. Este corre desde que entraste.',
      en: '25 minutes of work and 5 of rest. This one has been running since you arrived.',
    },
    acciones: [{ accion: 'terminar', texto: { es: 'Saltar al final', en: 'Skip to the end' } }],
    enlaces: [
      { texto: { es: 'Usarlo', en: 'Use it' }, url: 'https://pomodoro-timer-mu-azure.vercel.app' },
      { texto: codigo, url: `${GITHUB}Pomodoro-Timer` },
    ],
  },
  gastos: {
    nombre: { es: 'Control de gastos', en: 'Expense tracker' },
    dato: { es: 'React Native y Node.js', en: 'React Native and Node.js' },
    texto: {
      es: 'Mi app para saber en qué se va la plata, con su propio servidor. Registra un gasto y síguelo.',
      en: 'My app for seeing where the money goes, with its own server. Log an expense and follow it.',
    },
    acciones: [
      { accion: 'registrar', texto: { es: 'Registrar un gasto', en: 'Log an expense' } },
      { accion: 'colarse', texto: { es: 'Colarme sin sesión', en: 'Sneak in' } },
    ],
    enlaces: [{ texto: codigo, url: `${GITHUB}ExpenseApp` }],
  },
  neurolead: {
    nombre: igual('NeuroLead'),
    dato: { es: 'En Flowintelli', en: 'At Flowintelli' },
    texto: {
      es: 'Una recepcionista de IA que contesta el teléfono y agenda citas. Soy su desarrollador principal.',
      en: 'An AI receptionist that answers the phone and books appointments. I’m its lead developer.',
    },
    acciones: [{ accion: 'llamar', texto: { es: 'Hacer una llamada', en: 'Make a call' } }],
  },
  datos: {
    nombre: { es: 'Base de datos', en: 'Database' },
    dato: igual('PostgreSQL'),
    texto: {
      es: 'Cada cajón encendido es un gasto que registraste. Puedes intentar borrarlos.',
      en: 'Each lit drawer is an expense you logged. You can try to delete them.',
    },
    acciones: [{ accion: 'borrar', texto: igual('DROP TABLE') }],
  },
  contacto: {
    nombre: { es: '¿Hablamos?', en: 'Let’s talk' },
    texto: {
      es: 'Si tienes un proyecto o te falta alguien en el equipo, escríbeme.',
      en: 'If you have a project or your team is one person short, write to me.',
    },
    enlaces: [
      { texto: { es: 'Escribirme', en: 'Write to me' }, url: `mailto:${CORREO}` },
      { texto: igual('LinkedIn'), url: LINKEDIN },
    ],
  },
}

/** Las habitaciones del 602. */
export const HABITACIONES: Record<Sala, { nombre: Texto; ir: Texto; dia: Texto; noche: Texto }> = {
  salon: {
    nombre: { es: 'Salón', en: 'Living room' },
    ir: { es: 'Ir al salón', en: 'Go to the living room' },
    dia: {
      es: 'Un solo espacio, sin pasillos. La chimenea cuelga del techo.',
      en: 'One open space, no hallways. The fireplace hangs from the ceiling.',
    },
    noche: {
      es: 'Con la chimenea y la ciudad casi no hace falta más luz.',
      en: 'With the fireplace and the city, you hardly need another light.',
    },
  },
  cocina: {
    nombre: { es: 'Cocina', en: 'Kitchen' },
    ir: { es: 'Ir a la cocina', en: 'Go to the kitchen' },
    dia: {
      es: 'Piedra oscura y una barra larga para desayunar sin prisa.',
      en: 'Dark stone and a long bar for slow breakfasts.',
    },
    noche: { es: 'Tres lámparas sobre la barra y a cenar.', en: 'Three lamps over the bar, and dinner is on.' },
  },
  dormitorio: {
    nombre: { es: 'Dormitorio', en: 'Bedroom' },
    ir: { es: 'Ir al dormitorio', en: 'Go to the bedroom' },
    dia: {
      es: 'Detrás de los libros, con la ciudad al lado de la cama.',
      en: 'Behind the bookshelves, with the city next to the bed.',
    },
    noche: {
      es: 'La ciudad se queda encendida al otro lado del vidrio.',
      en: 'The city stays lit on the other side of the glass.',
    },
  },
}

export const TORRE = {
  apartamento: { es: 'Apartamento 602', en: 'Apartment 602' },
  reservar: { es: 'Reservar el 602', en: 'Book 602' },
  verVentana: { es: 'Ver mi ventana', en: 'See my window' },
  salir: { es: 'Salir', en: 'Leave' },
  hacerNoche: { es: 'Que se haga de noche', en: 'Make it night' },
  hacerDia: { es: 'Que se haga de día', en: 'Make it day' },
  reservado: {
    es: 'Reservado. Sal y busca tu ventana en la fachada.',
    en: 'Booked. Step outside and look for your window.',
  },
} satisfies Record<string, Texto>

/** La tarjeta de una habitación. El primer botón lleva a la siguiente y, en la última, a reservar. */
export function fichaDeSala({ sala, noche, reservada, recien }: Visita) {
  const aqui = HABITACIONES[SALAS[sala]]
  const siguiente = SALAS.at(sala + 1)
  const principal: Boton = siguiente
    ? { accion: 'avanzar', texto: HABITACIONES[siguiente].ir }
    : reservada
      ? { accion: 'salir', texto: TORRE.verVentana }
      : { accion: 'reservar', texto: TORRE.reservar }
  return {
    nombre: aqui.nombre,
    dato: TORRE.apartamento,
    texto: recien ? TORRE.reservado : noche ? aqui.noche : aqui.dia,
    acciones: [
      principal,
      { accion: 'luz', texto: noche ? TORRE.hacerDia : TORRE.hacerNoche },
      { accion: 'salir', texto: TORRE.salir },
    ] satisfies Boton[],
  }
}

/** Lo que se cuenta mientras algo ocurre en la escena. */
export type Narracion =
  | { clave: keyof typeof FRASES }
  | { clave: 'sale'; categoria: number }
  | { clave: 'listo'; gastos: number }
  | Extract<Resultado, { clave: 'gol' }>

export const CATEGORIAS: Record<Idioma, readonly string[]> = {
  es: ['Mercado', 'Bus', 'Café', 'Ahorro'],
  en: ['Groceries', 'Bus', 'Coffee', 'Savings'],
}

const FRASES = {
  sinSesion: { es: 'Una petición sin sesión intenta entrar…', en: 'A request with no session tries to get in…' },
  rechazado: {
    es: 'Error 401: sin sesión, el servidor rechaza la petición.',
    en: 'Error 401: with no session, the server rejects the request.',
  },
  jwtValido: {
    es: 'El servidor revisa tu sesión con un JWT. Es válida, pasas.',
    en: 'The server checks your session with a JWT. It’s valid, you’re in.',
  },
  express: {
    es: 'Express recibe la petición y prepara la consulta.',
    en: 'Express takes the request and prepares the query.',
  },
  haciaDatos: { es: 'Rumbo a PostgreSQL.', en: 'On its way to PostgreSQL.' },
  guardado: { es: 'Guardado en PostgreSQL. Se enciende un cajón.', en: 'Saved in PostgreSQL. A drawer lights up.' },
  vuelve: { es: 'La confirmación viaja de vuelta al teléfono.', en: 'The confirmation travels back to the phone.' },
  suena: { es: 'Riiing. Suena el teléfono del negocio…', en: 'Riiing. The business phone is ringing…' },
  contesta: {
    es: 'La IA contesta y pregunta qué necesita la persona.',
    en: 'The AI picks up and asks what the caller needs.',
  },
  busca: { es: 'Busca un hueco libre en la agenda.', en: 'It looks for a free slot in the calendar.' },
  agendada: {
    es: 'Cita agendada mientras el equipo seguía trabajando.',
    en: 'Appointment booked while the team kept working.',
  },
  completa: {
    es: 'La agenda se llenó. No caben más citas hoy.',
    en: 'The calendar is full. No more appointments fit today.',
  },
  denegado: { es: 'Permiso denegado. Buen intento.', en: 'Permission denied. Nice try.' },
  cruza: { es: 'Tres, dos, uno…', en: 'Three, two, one…' },
  encogido: {
    es: 'Has vuelto un poco más pequeño. Se pasa solo.',
    en: 'You came back a bit smaller. It wears off.',
  },
  parada: { es: 'Paradón. Vuelve a tirar.', en: 'Great save. Shoot again.' },
  copa: {
    es: '¡Campeón! En la app, la edición se guarda en el palmarés.',
    en: 'Champion! In the app, the tournament is saved with the past winners.',
  },
  leyendo: { es: 'Leyendo el código…', en: 'Reading the barcode…' },
  entra: { es: 'Código leído: una caja más en el estante.', en: 'Barcode read: one more box on the shelf.' },
  saca: { es: 'Código leído: una caja menos en el estante.', en: 'Barcode read: one box fewer on the shelf.' },
  lleno: { es: 'Estante lleno. Saca alguna.', en: 'The shelf is full. Take one out.' },
  vacio: { es: 'Ya no queda nada que sacar.', en: 'There’s nothing left to take out.' },
  descanso: {
    es: '¡Riiing! Cinco minutos para estirar las piernas.',
    en: 'Riiing! Five minutes to stretch your legs.',
  },
  trabajo: { es: '¡Riiing! De vuelta al trabajo.', en: 'Riiing! Back to work.' },
  ventana: {
    es: 'Esa que brilla es tu ventana. En el proyecto real pasa lo mismo.',
    en: 'The one glowing is your window. The real project does the same.',
  },
} satisfies Record<Exclude<Suceso, 'sale' | 'listo'> | Fase, Texto> & Record<string, Texto>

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
  if (n.clave === 'gol') {
    if (n.faltan === 1) return es ? '¡Gol! Te falta uno para la copa.' : 'Goal! One more for the cup.'
    return es ? '¡Gol! Te faltan dos para la copa.' : 'Goal! Two more for the cup.'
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
  existencias: { es: 'Existencias', en: 'In stock' },
} satisfies Record<string, Texto>

export const marcador = (goles: number, tiros: number, idioma: Idioma) =>
  idioma === 'es' ? `Goles ${goles} de ${tiros}` : `Goals ${goles} of ${tiros}`

interface Relato {
  titulo: Texto
  pasos: { piso?: Texto; texto: Texto }[]
  nota?: Texto
}

/** Lo que en la escena se juega, contado para la versión en texto. `piso` es dónde ocurre. */
export const PASOS: Record<'torre-vigia' | 'gastos' | 'neurolead', Relato> = {
  'torre-vigia': {
    titulo: { es: 'Qué se puede hacer en la versión 3D', en: 'What you can do in the 3D version' },
    pasos: [
      { texto: { es: 'Entrar al apartamento 602 por su ventana.', en: 'Enter apartment 602 through its window.' } },
      {
        texto: {
          es: 'Pasar del salón a la cocina y al dormitorio.',
          en: 'Walk from the living room to the kitchen and the bedroom.',
        },
      },
      { texto: { es: 'Cambiar entre día y noche.', en: 'Switch between day and night.' } },
      {
        texto: {
          es: 'Reservarlo y ver su ventana encendida en la fachada.',
          en: 'Book it and see its window lit on the facade.',
        },
      },
    ],
    nota: {
      es: 'La reserva es simulada: no se envía ni se guarda nada.',
      en: 'The booking is simulated: nothing is sent or saved.',
    },
  },
  gastos: {
    titulo: { es: 'Qué pasa al registrar un gasto', en: 'What happens when you log an expense' },
    pasos: [
      { piso: ROTULOS.frontend, texto: { es: 'La app envía POST /transactions.', en: 'The app sends POST /transactions.' } },
      {
        piso: ROTULOS.backend,
        texto: {
          es: 'El servidor revisa la sesión con un JWT. Sin sesión, responde 401 y rechaza la petición.',
          en: 'The server checks the session with a JWT. With no session, it answers 401 and rejects the request.',
        },
      },
      { piso: ROTULOS.backend, texto: FRASES.express },
      { piso: ROTULOS.datos, texto: { es: 'PostgreSQL guarda el gasto.', en: 'PostgreSQL saves the expense.' } },
      { piso: ROTULOS.frontend, texto: FRASES.vuelve },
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
