import { TEXTOS, type Idioma } from './idioma.ts'
import { ETAPAS, FORMACION, ORIGEN, type Etapa } from './trayectoria.ts'

function Fila({ etapa, idioma }: { etapa: Etapa; idioma: Idioma }) {
  return (
    <div className={`etapa ${etapa.id}`}>
      {/* La hebra se enciende al final de la línea, junto a las fechas o al nombre. */}
      <div className="hito" data-fibra="destino">
        <h3>{etapa.nombre}</h3>
        <p className="fechas">{etapa.fechas[idioma]}</p>
      </div>
      <div className="relato" data-fibra="obstaculo">
        <p className="puesto">{etapa.puesto[idioma]}</p>
        <p className="descripcion">{etapa.descripcion[idioma]}</p>
      </div>
    </div>
  )
}

function Trayectoria({ idioma }: { idioma: Idioma }) {
  return (
    <>
      <div className="grupo carril-derecha">
        <div className="carril" data-fibra="carril" aria-hidden="true" />
        <h2 id="trayectoria" data-fibra="destino">
          {TEXTOS[idioma].trayectoria}
        </h2>
        {ETAPAS.map((etapa) => (
          <Fila key={etapa.id} etapa={etapa} idioma={idioma} />
        ))}
      </div>
      <div className="grupo origen carril-izquierda">
        {/* A este carril las hebras llegan dentro del cable. */}
        <div className="carril" data-fibra="carril origen" aria-hidden="true" />
        <Fila etapa={ORIGEN} idioma={idioma} />
        <div className="estudios" data-fibra="obstaculo">
          <h3>{FORMACION.titulo[idioma]}</h3>
          <p>
            <strong>{FORMACION.centro}</strong> · {FORMACION.estudios[idioma]} ·{' '}
            {FORMACION.fechas[idioma]}
          </p>
          <p>{FORMACION.idiomas[idioma]}</p>
        </div>
      </div>
    </>
  )
}

export default Trayectoria
