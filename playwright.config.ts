import { defineConfig, type PlaywrightTestOptions } from '@playwright/test'

const DIRECCION = 'http://127.0.0.1:4179'
const CI = !!process.env.CI

const escritorio: Partial<PlaywrightTestOptions> = { viewport: { width: 1280, height: 800 } }
const movil: Partial<PlaywrightTestOptions> = { viewport: { width: 375, height: 667 }, hasTouch: true }

// En Linux, Firefox sin ventana no tiene WebGL, ni forzándolo en sus preferencias. Con ventana, sí:
// en la CI la abre en la pantalla virtual (Xvfb) que prepara el workflow.
const firefox = { browserName: 'firefox' as const, headless: !(CI && process.platform === 'linux') }

export default defineConfig({
  testDir: 'navegadores',
  // Sin tarjeta gráfica la escena se dibuja con el procesador, a pocos cuadros por segundo.
  // Son topes: cada prueba sigue en cuanto pasa lo que espera.
  timeout: 6 * 60_000,
  // Menos que el tope del workflow, para que siempre dé tiempo a escribir y guardar el informe.
  globalTimeout: CI ? 35 * 60_000 : 0,
  expect: { timeout: 60_000 },
  // De una en una: varias escenas a la vez se quitan el procesador unas a otras.
  workers: 1,
  retries: 0,
  forbidOnly: CI,
  reporter: [['list'], ['html', { open: 'never' }], ...(CI ? [['github'] as const] : [])],
  use: {
    baseURL: DIRECCION,
    locale: 'es-ES',
    screenshot: 'only-on-failure',
    trace: { mode: 'retain-on-failure', screenshots: false },
  },
  projects: [
    { name: 'chromium-escritorio', use: { browserName: 'chromium', ...escritorio } },
    { name: 'chromium-movil', use: { browserName: 'chromium', ...movil, isMobile: true } },
    { name: 'firefox-escritorio', use: { ...firefox, ...escritorio } },
    // Playwright no tiene `isMobile` en Firefox: se queda en tamaño y táctil.
    { name: 'firefox-movil', use: { ...firefox, ...movil } },
    { name: 'webkit-escritorio', use: { browserName: 'webkit', ...escritorio } },
    { name: 'webkit-movil', use: { browserName: 'webkit', ...movil, isMobile: true } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4179 --strictPort',
    url: DIRECCION,
    reuseExistingServer: false,
    timeout: 2 * 60_000,
  },
})
