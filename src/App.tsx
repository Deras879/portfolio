import { useEffect, useState } from 'react'
import Fibra from './Fibra.tsx'
import Proyectos from './Proyectos.tsx'
import Trayectoria from './Trayectoria.tsx'
import { idiomaInicial, recordarIdioma, TEXTOS, type Idioma } from './idioma.ts'

const IDIOMAS: { codigo: Idioma; nombre: string }[] = [
  { codigo: 'es', nombre: 'Español' },
  { codigo: 'en', nombre: 'English' },
]

const CORREO = 'derycard59@gmail.com'
const LINKEDIN = 'https://www.linkedin.com/in/deryam-arturo-cardenas-due%C3%B1as-829269256'

function App() {
  const [idioma, setIdioma] = useState(idiomaInicial)
  const textos = TEXTOS[idioma]

  useEffect(() => {
    document.documentElement.lang = idioma
  }, [idioma])

  function elegir(nuevo: Idioma) {
    setIdioma(nuevo)
    recordarIdioma(nuevo)
  }

  return (
    <div className="pagina">
      <Fibra />
      <header className="barra">
        <div role="group" aria-label={textos.selector} className="idiomas">
          {IDIOMAS.map(({ codigo, nombre }) => (
            <button
              key={codigo}
              type="button"
              lang={codigo}
              aria-label={`${codigo.toUpperCase()}, ${nombre}`}
              aria-pressed={idioma === codigo}
              onClick={() => elegir(codigo)}
            >
              {codigo.toUpperCase()}
            </button>
          ))}
        </div>
        <a href="https://github.com/Deras879">GitHub</a>
      </header>
      {/* data-fibra: la escena traza las hebras a partir de estos elementos. */}
      <main>
        <section className="portada" data-fibra="portada">
          <h1 data-fibra="nombre">Deryam Cárdenas</h1>
          <div className="textos" data-fibra="textos">
            <p className="especialidad">{textos.especialidad}</p>
            <p className="detalle">{textos.detalle}</p>
          </div>
        </section>
        <section className="proyectos" aria-labelledby="proyectos">
          <h2 id="proyectos" data-fibra="tituloProyectos">
            {textos.proyectos}
          </h2>
          <Proyectos idioma={idioma} />
        </section>
        <section className="trayectoria" aria-labelledby="trayectoria">
          <Trayectoria idioma={idioma} />
        </section>
        <section className="contacto carril-derecha" aria-labelledby="contacto">
          <div className="carril" data-fibra="carril" aria-hidden="true" />
          <div className="cierre" data-fibra="contacto">
            <h2 id="contacto">{textos.contacto}</h2>
            <p className="invitacion">{textos.invitacion}</p>
            <p className="etiqueta" id="correo">
              {textos.correo}
            </p>
            {/* Sin arrastre, el ratón selecciona el correo en vez de mover el enlace. */}
            <a
              className="correo"
              href={`mailto:${CORREO}`}
              draggable={false}
              aria-describedby="correo"
            >
              {CORREO}
            </a>
            <a className="linkedin" href={LINKEDIN}>
              LinkedIn
            </a>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
