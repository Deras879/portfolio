import { useEffect, useState, useSyncExternalStore } from 'react'
import Barra from './Barra.tsx'
import { idiomaInicial, recordarIdioma, TEXTOS, type Idioma } from './idioma.ts'
import Mundo from './Mundo.tsx'
import VersionTexto from './VersionTexto.tsx'

const TEXTO = '#texto'

function alCambiarHash(avisar: () => void) {
  addEventListener('hashchange', avisar)
  return () => removeEventListener('hashchange', avisar)
}

function App() {
  const [idioma, setIdioma] = useState(idiomaInicial)
  // Sin WebGL, o si la escena falla, la versión en texto es la página.
  const [sinMundo, setSinMundo] = useState(false)
  const pideTexto = useSyncExternalStore(alCambiarHash, () => location.hash === TEXTO)
  const enTexto = pideTexto || sinMundo
  const textos = TEXTOS[idioma]

  useEffect(() => {
    document.documentElement.lang = idioma
  }, [idioma])

  // Cada versión empieza por arriba.
  useEffect(() => {
    scrollTo({ top: 0, behavior: 'instant' })
  }, [enTexto])

  function elegir(nuevo: Idioma) {
    setIdioma(nuevo)
    recordarIdioma(nuevo)
  }

  if (enTexto) {
    return (
      <VersionTexto idioma={idioma} aviso={sinMundo ? textos.sinMundo : undefined}>
        <Barra
          idioma={idioma}
          alElegir={elegir}
          cambio={sinMundo ? undefined : { texto: textos.verMundo, destino: '#mundo' }}
        />
      </VersionTexto>
    )
  }
  return (
    <Mundo idioma={idioma} alFallar={() => setSinMundo(true)}>
      <Barra idioma={idioma} alElegir={elegir} cambio={{ texto: textos.verTexto, destino: TEXTO }} />
    </Mundo>
  )
}

export default App
