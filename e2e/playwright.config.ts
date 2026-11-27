import { defineConfig, devices } from '@playwright/test'
import { APP_PORT, APP_URL, NEG_SERVERS, TARGET, WITH_NEG_SERVERS, validEnv } from './support/env'

// Navegador del sistema (no se descargan navegadores; no ejecutar `npx playwright install`).
// Por defecto Chrome; con E2E_CHANNEL=msedge se usa Edge si esta instalado.
const channel = process.env.E2E_CHANNEL ?? 'chrome'

// dev-e2e (defecto): `vite --mode e2e`; en ese modo el adaptador de wallet de la app lee
// window.__HM_TEST_WALLET__ (seam, plan §2). preview: build de produccion (sin seam) para S3-S-01.
function appServer(port: number, env: Record<string, string>) {
  const common = `--host 127.0.0.1 --port ${port} --strictPort --bypass-lock`
  const command =
    TARGET === 'preview'
      ? `npm --prefix ../app run build && npm --prefix ../app run preview -- ${common}`
      : `npm --prefix ../app run dev -- --mode e2e ${common}`
  return {
    command,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env,
    stdout: 'ignore' as const,
    stderr: 'pipe' as const,
  }
}

const negServers = WITH_NEG_SERVERS
  ? Object.values(NEG_SERVERS).map((s) => appServer(s.port, { ...s.env }))
  : []

// Los viewports pequenos solo corren las pantallas publicas de lectura y a11y/responsive.
const publicSpecs = /(landing|marketplace|responsive|a11y)\.spec\.ts/

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 2,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: APP_URL,
    channel,
    headless: true,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-AR',
    // Cada test parte de storage vacio (el localStorage guarda intenciones pendientes de compra).
    storageState: undefined,
  },
  projects: [
    { name: 'desktop-1280', use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1280, height: 800 } } },
    {
      name: 'tablet-768',
      testMatch: publicSpecs,
      use: { ...devices['Desktop Chrome'], channel, viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'mobile-360',
      testMatch: publicSpecs,
      use: { ...devices['Desktop Chrome'], channel, viewport: { width: 360, height: 740 }, hasTouch: true },
    },
  ],
  webServer: [appServer(APP_PORT, { ...validEnv }), ...negServers],
})
