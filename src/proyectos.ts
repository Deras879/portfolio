import buscador from './imagenes/torre-buscador.webp'
import ficha from './imagenes/torre-ficha.webp'
import pomodoro from './imagenes/pomodoro.webp'
import terraza from './imagenes/torre-terraza.webp'
import terrazaMovil from './imagenes/torre-terraza-movil.webp'
import type { Texto } from './idioma.ts'

export interface Imagen {
  /** Clase que la coloca en la composición. */
  clase: string
  src: string
  /** Recorte para pantallas estrechas. */
  movil?: { src: string; ancho: number; alto: number }
  ancho: number
  alto: number
  alt: Texto
}

export interface Proyecto {
  id: string
  nombre: Texto
  descripcion: Texto
  tecnologias: string
  demo?: string
  codigo?: string
  imagenes?: Imagen[]
}

export interface Grupo {
  id: string
  titulo: Texto
  proyectos: Proyecto[]
}

const igual = (nombre: string): Texto => ({ es: nombre, en: nombre })

export const GRUPOS: Grupo[] = [
  {
    id: 'propios',
    titulo: { es: 'Proyectos propios', en: 'Personal projects' },
    proyectos: [
      {
        id: 'torre-vigia',
        nombre: igual('Torre Vigía'),
        descripcion: {
          es: 'Sala de ventas virtual de una torre ficticia: buscas un apartamento, lo recorres en 3D, lo comparas y simulas la reserva.',
          en: 'Virtual showroom for a fictional tower: search for an apartment, walk through it in 3D, compare it and simulate the booking.',
        },
        tecnologias: 'React · TypeScript · Three.js · GSAP',
        imagenes: [
          {
            clase: 'terraza',
            src: terraza,
            movil: { src: terrazaMovil, ancho: 528, alto: 588 },
            ancho: 1280,
            alto: 720,
            alt: {
              es: 'Recorrido 3D por la terraza de un ático de noche, con una hoguera, sofás y un plano que marca la posición.',
              en: '3D walkthrough of a penthouse terrace at night, with a fire pit, sofas and a floor plan marking the position.',
            },
          },
          {
            clase: 'buscador',
            src: buscador,
            ancho: 700,
            alto: 399,
            alt: {
              es: 'Buscador de apartamentos: la torre con las ventanas disponibles encendidas, junto a los filtros de tipo, vista, precio y altura.',
              en: 'Apartment search: the tower with its available windows lit, next to filters for type, view, price and height.',
            },
          },
          {
            clase: 'ficha',
            src: ficha,
            ancho: 326,
            alto: 717,
            alt: {
              es: 'Ficha de un apartamento en el móvil, con el dormitorio en 3D, el precio, el plano y el botón de reserva.',
              en: 'Apartment page on a phone, with the bedroom in 3D, the price, the floor plan and the booking button.',
            },
          },
        ],
      },
      {
        id: 'torneo',
        nombre: { es: 'Torneo', en: 'Tournament' },
        descripcion: {
          es: 'App para montar una Champions de FC 26 entre amigos: sorteo, partidos, goleadores y palmarés.',
          en: 'An app to run an FC 26 Champions League with friends: draw, matches, top scorers and past winners.',
        },
        tecnologias: 'React Native · Expo · Zustand',
        codigo: 'https://github.com/Deras879/UEFA_CL',
      },
      {
        id: 'inventario',
        nombre: { es: 'Inventario', en: 'Inventory' },
        descripcion: {
          es: 'App de prueba para llevar un almacén con la cámara del móvil: lee el código de barras y suma o resta existencias.',
          en: 'A test app that keeps stock with the phone camera: it reads the barcode and adds or subtracts units.',
        },
        tecnologias: 'React Native · Expo',
        codigo: 'https://github.com/Deras879/Inventory-App',
      },
      {
        id: 'gastos',
        nombre: { es: 'Control de gastos', en: 'Expense tracker' },
        descripcion: {
          es: 'App móvil para registrar ingresos y gastos, ver en qué se va el dinero y ahorrar por metas. Con servidor y base de datos propios.',
          en: 'Mobile app to log income and expenses, see where the money goes and save towards goals. With its own server and database.',
        },
        tecnologias: 'React Native · Expo · Node.js · PostgreSQL',
        codigo: 'https://github.com/Deras879/ExpenseApp',
      },
      {
        id: 'pomodoro',
        nombre: igual('Pomodoro'),
        descripcion: {
          es: 'Temporizador de concentración con tiempos configurables, barra de progreso y sonidos.',
          en: 'Focus timer with configurable intervals, a progress bar and sounds.',
        },
        tecnologias: 'React · Zustand',
        demo: 'https://pomodoro-timer-mu-azure.vercel.app',
        codigo: 'https://github.com/Deras879/Pomodoro-Timer',
        imagenes: [
          {
            clase: 'reloj',
            src: pomodoro,
            ancho: 960,
            alto: 840,
            alt: {
              es: 'Temporizador en 25:00, con la barra de progreso arriba y los botones de iniciar y reiniciar.',
              en: 'Timer at 25:00, with the progress bar above and the start and restart buttons.',
            },
          },
        ],
      },
    ],
  },
  {
    id: 'flowintelli',
    titulo: { es: 'En Flowintelli', en: 'At Flowintelli' },
    proyectos: [
      {
        id: 'neurolead',
        nombre: igual('NeuroLead'),
        descripcion: {
          es: 'Desarrollador principal de una recepcionista de IA que contesta llamadas y agenda citas para negocios de servicios. En uso interno, próxima a lanzarse.',
          en: 'Lead developer of an AI receptionist that answers calls and books appointments for service businesses. In internal use, close to launch.',
        },
        tecnologias: 'React · Node.js · Redis · n8n · Azure',
      },
    ],
  },
  {
    id: 'henry',
    titulo: { es: 'Formación en Henry', en: 'Training at Henry' },
    proyectos: [
      {
        id: 'countries',
        nombre: igual('Countries'),
        descripcion: {
          es: 'Buscador de países con filtros, orden y registro de actividades turísticas.',
          en: 'Country explorer with filters, sorting and tourist activity records.',
        },
        tecnologias: 'React · Redux · Express · PostgreSQL',
        codigo: 'https://github.com/Deras879/PI-Countries',
      },
      {
        id: 'rick-and-morty',
        nombre: igual('Rick and Morty'),
        descripcion: {
          es: 'Buscador de personajes de la serie, con registro de usuarios y favoritos.',
          en: 'Character search for the show, with user sign-up and favorites.',
        },
        tecnologias: 'React · Redux · Express · Sequelize',
        codigo: 'https://github.com/Deras879/Proyecto-integrador',
      },
    ],
  },
]
