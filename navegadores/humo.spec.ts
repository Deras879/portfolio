import { expect, test as base, type Locator, type Page } from '@playwright/test'

const NOMBRE = 'Deryam Cárdenas'

const test = base.extend<{ sinErrores: void }>({
  // Vale para todas las pruebas: ninguna acaba bien si la página lanzó un error.
  sinErrores: [
    async ({ page }, seguir) => {
      const errores: string[] = []
      page.on('pageerror', (error) => errores.push(error.stack || error.message))
      await seguir()
      expect(errores, 'errores de JavaScript en la página').toEqual([])
    },
    { auto: true },
  ],
})

/** Con el dedo en móvil y con el ratón en escritorio. */
const pulsar = (donde: Locator) => (test.info().project.use.hasTouch ? donde.tap() : donde.click())

const tarjeta = (page: Page) => page.locator('.tarjeta')

/**
 * Sin WebGL 2 en esta máquina no hay escena que comprobar. En local la prueba se salta;
 * en la CI falla, para que un verde signifique siempre que se comprobó.
 * Se mira en un lienzo aparte, así que un fallo de la escena no se confunde con falta de WebGL.
 */
async function exigirWebGL(page: Page) {
  const hayWebGL = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  })
  if (hayWebGL) return
  const motivo = `${test.info().project.name}: no hay WebGL 2 en esta máquina y la escena queda sin comprobar`
  if (process.env.CI) throw new Error(motivo)
  test.skip(true, motivo)
}

/** Abre la página y espera a que la escena esté lista. */
async function abrirMundo(page: Page) {
  await page.goto('/')
  await exigirWebGL(page)
  await expect(page.locator('.escena.lista'), 'la escena 3D se abre').toBeAttached({ timeout: 3 * 60_000 })
}

async function comprobarTexto(page: Page) {
  const proyectos = page.getByRole('region', { name: 'Proyectos', exact: true }).getByRole('article')
  await expect(proyectos.first()).toBeVisible()
  for (const proyecto of await proyectos.all()) {
    await expect(proyecto.getByRole('heading')).toHaveText(/\S/)
    await expect(proyecto.locator('.descripcion')).toHaveText(/\S/)
  }
  const contacto = page.getByRole('region', { name: 'Contacto', exact: true })
  await expect(contacto.locator('a[href^="mailto:"]')).toBeVisible()
  await expect(contacto.getByRole('link', { name: 'LinkedIn' })).toBeVisible()
}

/** Lo que sobresale la página, sin contar la barra de desplazamiento, y hasta dónde llega al empujarla. */
const medirAncho = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready
    scrollTo({ left: 1000, behavior: 'instant' })
    const { scrollWidth, clientWidth } = document.documentElement
    return { sobra: scrollWidth - clientWidth, desplazado: scrollX }
  })

test('carga sin errores y enseña el nombre y el botón para empezar', async ({ page }) => {
  await abrirMundo(page)
  await expect(page.getByRole('heading', { level: 1, name: NOMBRE })).toBeAttached()
  await expect(tarjeta(page).getByRole('heading', { name: NOMBRE })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Empezar a bajar' })).toBeVisible()
})

test.describe('dentro de la escena', () => {
  // La misma página con menos píxeles que dibujar: sin tarjeta gráfica va varias veces más rápido.
  test.use({ deviceScaleFactor: 0.25 })

  test('las paradas del mapa se recorren y la tarjeta cambia con cada una', async ({ page }) => {
    await abrirMundo(page)
    const paradas = page.getByRole('navigation', { name: 'Paradas' }).getByRole('button')
    const nombres = await paradas.allTextContents()
    expect(nombres.length).toBeGreaterThan(1)

    const verParada = async (i: number) => {
      await expect(paradas.nth(i)).toHaveAttribute('aria-current', 'step')
      await expect(tarjeta(page).getByRole('heading')).toHaveText(nombres[i])
      await expect(tarjeta(page).locator('.contenido .relato')).toHaveText(/\S/)
      return tarjeta(page).locator('.contenido').innerText()
    }

    const vistas = [await verParada(0)]
    await pulsar(page.getByRole('button', { name: 'Empezar a bajar' }))
    vistas.push(await verParada(1))
    for (let i = 2; i < nombres.length; i++) {
      await pulsar(paradas.nth(i))
      vistas.push(await verParada(i))
    }
    expect(new Set(vistas).size, 'cada parada tiene su propia tarjeta').toBe(nombres.length)
  })

  test('registrar un gasto llega hasta el final de su narración', async ({ page }) => {
    await abrirMundo(page)
    await pulsar(page.getByRole('button', { name: 'Ir a Control de gastos' }))
    await pulsar(page.getByRole('button', { name: 'Registrar un gasto' }))
    const narracion = page.getByRole('status')
    await expect(narracion).toHaveText(/\S/)
    await expect(narracion).toHaveText(/^Listo\./, { timeout: 4 * 60_000 })
  })
})

test('el cambio a inglés funciona y se conserva al recargar', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Desarrollador Full Stack · IA aplicada')).toBeVisible()
  await pulsar(page.getByRole('button', { name: 'EN, English' }))

  const verEnIngles = async () => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('button', { name: 'EN, English' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Full Stack Developer · Applied AI')).toBeVisible()
  }
  await verEnIngles()
  await page.reload()
  await verEnIngles()
})

test('la versión en texto se abre con los proyectos y el contacto', async ({ page }) => {
  await page.goto('/')
  await exigirWebGL(page)
  await pulsar(page.getByRole('link', { name: 'Versión en texto' }))
  await expect(page).toHaveURL(/#texto$/)
  await comprobarTexto(page)
})

test('sin WebGL aparece la versión en texto', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tipo: string, ...resto: unknown[]) {
      return tipo.includes('webgl') ? null : Reflect.apply(original, this, [tipo, ...resto])
    } as typeof original
  })
  await page.goto('/')
  await expect(page.getByText('El mundo 3D no puede abrirse en este navegador.')).toBeVisible()
  await comprobarTexto(page)
})

test.describe('a 375 px no hay desplazamiento horizontal', () => {
  test.use({ viewport: { width: 375, height: 667 } })

  test('en el mundo', async ({ page }) => {
    await page.goto('/')
    await exigirWebGL(page)
    await expect(tarjeta(page).getByRole('button')).toBeVisible()
    expect(await medirAncho(page)).toEqual({ sobra: 0, desplazado: 0 })
  })

  test('en la versión en texto', async ({ page }) => {
    await page.goto('/#texto')
    await comprobarTexto(page)
    expect(await medirAncho(page)).toEqual({ sobra: 0, desplazado: 0 })
  })
})
