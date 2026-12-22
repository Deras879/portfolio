import type { ReactNode } from 'react'
import Atardecer from './Atardecer.tsx'
import { CORREO, LINKEDIN } from './contacto.ts'
import { TEXTOS, type Idioma } from './idioma.ts'
import { PARADAS, PASOS } from './paradas.ts'
import { GRUPOS, type Proyecto } from './proyectos.ts'
import { ETAPAS, FORMACION } from './trayectoria.ts'

const esRelato = (id: string): id is keyof typeof PASOS => id in PASOS

/** Lo que en la escena se ve jugando, contado paso a paso. */
function Pasos({ de, idioma }: { de: keyof typeof PASOS; idioma: Idioma }) {
  const { titulo, pasos, nota } = PASOS[de]
  return (
    <div className="viaje">
      <p className="viaje-titulo" id={`viaje-${de}`}>
        {titulo[idioma]}
      </p>
      <ol aria-labelledby={`viaje-${de}`}>
        {pasos.map(({ piso, texto }) => (
          <li key={texto.es}>
            {piso ? <strong className={`piso ${piso.es.toLowerCase()}`}>{piso[idioma]}</strong> : null}
            {texto[idioma]}
          </li>
        ))}
      </ol>
      {nota ? <p className="viaje-nota">{nota[idioma]}</p> : null}
    </div>
  )
}

function Ficha({ proyecto, idioma }: { proyecto: Proyecto; idioma: Idioma }) {
  const { id, demo, codigo, imagenes = [] } = proyecto
  const nombre = proyecto.nombre[idioma]
  const enlaces = [
    { texto: TEXTOS[idioma].demo, url: demo },
    { texto: TEXTOS[idioma].codigo, url: codigo },
  ].filter(({ url }) => url)

  return (
    <article className={`proyecto ${id}`} aria-labelledby={id}>
      <div className="explicacion">
        <h4 id={id}>{nombre}</h4>
        <p className="descripcion">{proyecto.descripcion[idioma]}</p>
        <p className="tecnologias">{proyecto.tecnologias}</p>
        {enlaces.length > 0 ? (
          <p className="enlaces">
            {enlaces.map(({ texto, url }) => (
              <a key={url} href={url} aria-label={`${texto}: ${nombre}`}>
                {texto}
              </a>
            ))}
          </p>
        ) : null}
      </div>
      {imagenes.map(({ clase, src, movil, ancho, alto, alt }) => (
        <picture key={clase} className={clase}>
          {movil ? (
            <source media="(max-width: 48rem)" srcSet={movil.src} width={movil.ancho} height={movil.alto} />
          ) : null}
          <img src={src} width={ancho} height={alto} alt={alt[idioma]} loading="lazy" decoding="async" />
        </picture>
      ))}
      {esRelato(id) ? <Pasos de={id} idioma={idioma} /> : null}
    </article>
  )
}

interface Props {
  idioma: Idioma
  /** Por qué se ve esta versión, si no se ha elegido. */
  aviso?: string
  children: ReactNode
}

function VersionTexto({ idioma, aviso, children }: Props) {
  const textos = TEXTOS[idioma]
  return (
    <div className="pagina">
      {children}
      <main>
        <section className="portada">
          <Atardecer />
          {aviso ? <p className="aviso">{aviso}</p> : null}
          <h1>Deryam Cárdenas</h1>
          <p className="especialidad">{textos.especialidad}</p>
          <p className="detalle">{textos.detalle}</p>
          <p className="origen">{PARADAS.inicio.texto[idioma]}</p>
        </section>
        <section className="proyectos" aria-labelledby="proyectos">
          <h2 id="proyectos">{textos.proyectos}</h2>
          {GRUPOS.map(({ id, titulo, proyectos }) => (
            <div key={id} className={`grupo ${id}`}>
              <h3>{titulo[idioma]}</h3>
              {proyectos.map((proyecto) => (
                <Ficha key={proyecto.id} proyecto={proyecto} idioma={idioma} />
              ))}
            </div>
          ))}
        </section>
        <section className="trayectoria" aria-labelledby="trayectoria">
          <h2 id="trayectoria">{textos.trayectoria}</h2>
          {ETAPAS.map((etapa) => (
            <div key={etapa.id} className="etapa">
              <h3>{etapa.nombre}</h3>
              <p className="fechas">{etapa.fechas[idioma]}</p>
              <p className="puesto">{etapa.puesto[idioma]}</p>
              <p className="descripcion">{etapa.descripcion[idioma]}</p>
            </div>
          ))}
          <div className="estudios">
            <h3>{FORMACION.titulo[idioma]}</h3>
            <p>
              <strong>{FORMACION.centro}</strong> · {FORMACION.estudios[idioma]} · {FORMACION.fechas[idioma]}
            </p>
            <p>{FORMACION.idiomas[idioma]}</p>
          </div>
        </section>
        <section className="contacto" aria-labelledby="contacto">
          <h2 id="contacto">{textos.contacto}</h2>
          <p className="invitacion">{textos.invitacion}</p>
          {/* Sin arrastre, el ratón selecciona el correo en vez de mover el enlace. */}
          <a className="correo" href={`mailto:${CORREO}`} draggable={false}>
            {CORREO}
          </a>
          <a className="linkedin" href={LINKEDIN}>
            LinkedIn
          </a>
        </section>
      </main>
    </div>
  )
}

export default VersionTexto
