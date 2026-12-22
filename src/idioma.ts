export type Idioma = 'es' | 'en'

const CLAVE = 'idioma'

export const TEXTOS = {
  es: {
    especialidad: 'Desarrollador Full Stack · IA aplicada',
    detalle: 'Aplicaciones web, integración de IA y automatización con n8n',
    proyectos: 'Proyectos',
    trayectoria: 'Trayectoria',
    contacto: 'Contacto',
    invitacion: '¿Tienes un proyecto o buscas a alguien para tu equipo? Escríbeme.',
    correo: 'Correo',
    selector: 'Idioma',
    demo: 'Demo',
    codigo: 'Código',
  },
  en: {
    especialidad: 'Full Stack Developer · Applied AI',
    detalle: 'Web apps, AI integration & n8n automation',
    proyectos: 'Projects',
    trayectoria: 'Experience',
    contacto: 'Contact',
    invitacion: 'Have a project, or looking for someone for your team? Write to me.',
    correo: 'Email',
    selector: 'Language',
    demo: 'Demo',
    codigo: 'Code',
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
