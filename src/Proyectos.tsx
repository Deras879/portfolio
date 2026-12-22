import { TEXTOS, type Idioma } from './idioma.ts'
import { GRUPOS, type Proyecto } from './proyectos.ts'

function Ficha({ proyecto, idioma }: { proyecto: Proyecto; idioma: Idioma }) {
  const { id, demo, codigo, imagenes = [] } = proyecto
  const nombre = proyecto.nombre[idioma]
  const enlaces = [
    { texto: TEXTOS[idioma].demo, url: demo },
    { texto: TEXTOS[idioma].codigo, url: codigo },
  ].filter(({ url }) => url)

  return (
    <article className={`proyecto ${id}`} aria-labelledby={id}>
      {/* La hebra de este proyecto llega hasta su nombre. */}
      <h4 id={id} data-fibra="destino">
        {nombre}
      </h4>
      {imagenes.map(({ clase, src, movil, ancho, alto, alt }) => (
        <picture key={clase} className={clase} data-fibra="obstaculo">
          {movil && (
            <source
              media="(max-width: 48rem)"
              srcSet={movil.src}
              width={movil.ancho}
              height={movil.alto}
            />
          )}
          <img
            src={src}
            width={ancho}
            height={alto}
            alt={alt[idioma]}
            loading="lazy"
            decoding="async"
          />
        </picture>
      ))}
      <div className="explicacion" data-fibra="obstaculo">
        <p className="descripcion">{proyecto.descripcion[idioma]}</p>
        <p className="tecnologias">{proyecto.tecnologias}</p>
        {enlaces.length > 0 && (
          <p className="enlaces">
            {enlaces.map(({ texto, url }) => (
              <a key={url} href={url} aria-label={`${texto}: ${nombre}`}>
                {texto}
              </a>
            ))}
          </p>
        )}
      </div>
    </article>
  )
}

function Proyectos({ idioma }: { idioma: Idioma }) {
  return GRUPOS.map(({ id, titulo, continua, carril, proyectos }) => (
    <div key={id} className={`grupo ${id} carril-${carril}`}>
      {/* Espacio reservado para la fibra: la escena la hace pasar por dentro. */}
      <div className="carril" data-fibra="carril" aria-hidden="true" />
      {continua ? (
        <p className="rotulo" data-fibra="obstaculo" aria-hidden="true">
          {titulo[idioma]}
        </p>
      ) : (
        <h3 className="rotulo" data-fibra="obstaculo">
          {titulo[idioma]}
        </h3>
      )}
      {proyectos.map((proyecto) => (
        <Ficha key={proyecto.id} proyecto={proyecto} idioma={idioma} />
      ))}
    </div>
  ))
}

export default Proyectos
