import type { Idioma } from './idioma.ts'

type Texto = Record<Idioma, string>

export interface Etapa {
  id: string
  nombre: string
  puesto: Texto
  fechas: Texto
  descripcion: Texto
}

const FULL_STACK: Texto = { es: 'Desarrollador Full Stack', en: 'Full Stack Developer' }

/** Del presente hacia atrás, hasta llegar a la fibra. */
export const ETAPAS: Etapa[] = [
  {
    id: 'flowintelli',
    nombre: 'Flowintelli',
    puesto: FULL_STACK,
    fechas: { es: 'mar 2025 – actualidad', en: 'Mar 2025 – present' },
    descripcion: {
      es: 'Construyo productos con IA y aplicaciones web y móviles para la empresa y sus clientes, y despliego servicios en Azure.',
      en: 'I build AI products and web and mobile apps for the company and its clients, and deploy services on Azure.',
    },
  },
  {
    id: 'freelance',
    nombre: 'Freelance',
    puesto: FULL_STACK,
    fechas: { es: 'oct 2025 – abr 2026', en: 'Oct 2025 – Apr 2026' },
    descripcion: {
      es: 'Colaboré en el frontend de un panel web para un cliente: login, administración y paginación del lado del servidor.',
      en: "Contributed to the front end of a client's web dashboard: login, admin panel and server-side pagination.",
    },
  },
]

/** El primer oficio: junto a él, la fibra vuelve a ser cable. */
export const ORIGEN: Etapa = {
  id: 'avaluz',
  nombre: 'AVALUZ',
  puesto: { es: 'Técnico de fibra óptica', en: 'Fiber optic technician' },
  fechas: { es: 'jun 2023 – oct 2024', en: 'Jun 2023 – Oct 2024' },
  descripcion: {
    es: 'Instalé y mantuve redes de fibra óptica, coordiné un pequeño equipo y atendí a los clientes.',
    en: 'Installed and maintained fiber optic networks, coordinated a small team and provided customer service.',
  },
}

export const FORMACION = {
  titulo: { es: 'Formación e idiomas', en: 'Education and languages' },
  centro: 'Henry',
  estudios: { es: 'Desarrollo web Full Stack', en: 'Full Stack web development' },
  fechas: { es: 'jun 2023 – feb 2024', en: 'Jun 2023 – Feb 2024' },
  idiomas: {
    es: 'Español nativo · Inglés C1 (EF SET)',
    en: 'Native Spanish · English C1 (EF SET)',
  },
}
