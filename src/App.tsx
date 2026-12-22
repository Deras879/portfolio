import { useEffect, useState } from 'react'
import Fibra from './Fibra.tsx'
import { idiomaInicial, recordarIdioma, TEXTOS, type Idioma } from './idioma.ts'

const IDIOMAS: { codigo: Idioma; nombre: string }[] = [
  { codigo: 'es', nombre: 'Español' },
  { codigo: 'en', nombre: 'English' },
]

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
    <div className="portada">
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
      <main className="presentacion">
        <h1>Deryam Cárdenas</h1>
        <p className="especialidad">{textos.especialidad}</p>
        <p className="detalle">{textos.detalle}</p>
      </main>
    </div>
  )
}

export default App
