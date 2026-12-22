import { GITHUB } from './contacto.ts'
import { TEXTOS, type Idioma } from './idioma.ts'

const IDIOMAS: { codigo: Idioma; nombre: string }[] = [
  { codigo: 'es', nombre: 'Español' },
  { codigo: 'en', nombre: 'English' },
]

export interface Cambio {
  texto: string
  destino: string
}

interface Props {
  idioma: Idioma
  alElegir: (idioma: Idioma) => void
  /** Enlace a la otra versión, si se puede abrir. */
  cambio?: Cambio
}

function Barra({ idioma, alElegir, cambio }: Props) {
  return (
    <header className="barra">
      {cambio ? (
        <a className="cambio" href={cambio.destino}>
          {cambio.texto}
        </a>
      ) : null}
      <div role="group" aria-label={TEXTOS[idioma].selector} className="idiomas">
        {IDIOMAS.map(({ codigo, nombre }) => (
          <button
            key={codigo}
            type="button"
            lang={codigo}
            aria-label={`${codigo.toUpperCase()}, ${nombre}`}
            aria-pressed={idioma === codigo}
            onClick={() => alElegir(codigo)}
          >
            {codigo.toUpperCase()}
          </button>
        ))}
      </div>
      <a className="github" href={GITHUB}>
        GitHub
      </a>
    </header>
  )
}

export default Barra
