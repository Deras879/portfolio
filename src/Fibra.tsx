import { useEffect, useRef } from 'react'

/** Decorativa: si WebGL o la descarga del 3D fallan, la portada queda completa sin ella. */
function Fibra() {
  const caja = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const destino = caja.current!
    const lienzo = document.createElement('canvas')
    // Se pide el contexto antes de descargar three: sin WebGL no se descarga nada.
    const gl = lienzo.getContext('webgl2', { antialias: true, alpha: true })
    if (!gl) return

    let desmontado = false
    let detener: (() => void) | undefined

    import('./escena/escena.ts')
      .then(({ montarEscena }) => {
        if (desmontado) return
        destino.append(lienzo)
        detener = montarEscena(lienzo, gl, destino.parentElement!)
      })
      .catch((error: unknown) => {
        lienzo.remove()
        console.warn('La escena 3D no se pudo cargar.', error)
      })

    return () => {
      desmontado = true
      detener?.()
      lienzo.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [])

  return <div ref={caja} className="fibra" aria-hidden="true" />
}

export default Fibra
