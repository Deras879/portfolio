import { StrictMode } from 'react'
import { preload } from 'react-dom'
import { createRoot } from 'react-dom/client'
import letra from '@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2?url'
import App from './App.tsx'
import './estilos.css'

// El nombre se lee nada más llegar: su letra no espera a la hoja de estilos.
preload(letra, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
