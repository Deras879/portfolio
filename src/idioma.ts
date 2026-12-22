export type Idioma = 'es' | 'en'

export type Texto = Record<Idioma, string>

const CLAVE = 'idioma'

export const TEXTOS = {
  es: {
    especialidad: 'Desarrollador Full Stack · IA aplicada',
    detalle: 'Aplicaciones web, integración de IA y automatización con n8n',
    proyectos: 'Proyectos',
    trayectoria: 'Trayectoria',
    contacto: 'Contacto',
    invitacion: '¿Tienes un proyecto o buscas a alguien para tu equipo? Escríbeme.',
    selector: 'Idioma',
    demo: 'Demo',
    codigo: 'Código',
    verTexto: 'Versión en texto',
    verMundo: 'Ver en 3D',
    sinMundo: 'El mundo 3D no puede abrirse en este navegador. Aquí está todo el contenido.',
    empezar: 'Empezar a bajar',
    mover: 'Desplázate para caminar, o usa las flechas. Con espacio salta.',
    moverTactil: 'Desliza para caminar. Toca al técnico y salta.',
    cargando: 'Cargando el mundo 3D…',
    escena: 'Escena 3D: un técnico de fibra baja desde la calle hasta la base de datos',
    paradas: 'Paradas',
    irA: 'Ir a',
    habitaciones: 'Habitaciones',
    escenaLoft: 'Escena 3D: el técnico recorre un loft con salón, cocina y dormitorio',
  },
  en: {
    especialidad: 'Full Stack Developer · Applied AI',
    detalle: 'Web apps, AI integration & n8n automation',
    proyectos: 'Projects',
    trayectoria: 'Experience',
    contacto: 'Contact',
    invitacion: 'Have a project, or looking for someone for your team? Write to me.',
    selector: 'Language',
    demo: 'Demo',
    codigo: 'Code',
    verTexto: 'Text version',
    verMundo: 'See it in 3D',
    sinMundo: 'The 3D world can’t open in this browser. All the content is here.',
    empezar: 'Start the descent',
    mover: 'Scroll to walk, or use the arrow keys. Space to jump.',
    moverTactil: 'Swipe to walk. Tap the technician to jump.',
    cargando: 'Loading the 3D world…',
    escena: '3D scene: a fiber technician goes down from the street to the database',
    paradas: 'Stops',
    irA: 'Go to',
    habitaciones: 'Rooms',
    escenaLoft: '3D scene: the technician walks through a loft with a living room, kitchen and bedroom',
  },
} as const

function esIdioma(valor: unknown): valor is Idioma {
  return valor === 'es' || valor === 'en'
}

/** La elección guardada manda; si no hay, el primer idioma del navegador que tengamos; si no, inglés. */
export function idiomaInicial(): Idioma {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (esIdioma(guardado)) return guardado
  } catch {
    // Almacenamiento bloqueado: seguimos con el idioma del navegador.
  }
  return navigator.languages.map((l) => l.slice(0, 2).toLowerCase()).find(esIdioma) ?? 'en'
}

export function recordarIdioma(idioma: Idioma) {
  try {
    localStorage.setItem(CLAVE, idioma)
  } catch {
    // Sin almacenamiento, la elección vale solo para esta visita.
  }
}
