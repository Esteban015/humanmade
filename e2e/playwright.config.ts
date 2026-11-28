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

// Politica de viewports (INC4A-QA-02, V-01):
//  - 1280 (desktop-1280), 768 (tablet-768) y 360 (mobile-360): suite COMPLETA (las dos primeras ya existian; en 768 y 360
//    la suite completa es nueva en 4A porque el header cambia de banda).
//  - 1920, 1440, 1024 y 390: solo specs de layout/overflow/a11y/responsive y copy (no multiplican el tiempo: el flujo
//    funcional no depende del ancho mas alla de las bandas de header ya cubiertas por 1280/768/360).
const layoutSpecs = /(layout|responsive|a11y|copy)\.spec\.ts/
// Oraculo D-4A-06 (INC4A-QA-05): fija sus propios viewports (setViewportSize); corre una sola vez, en desktop-1440.
const balanceSpec = /header-balance\.spec\.ts/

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
    { name: 'desktop-1280', testIgnore: [balanceSpec, /public-smoke/], use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1280, height: 800 } } },
    { name: 'tablet-768', testIgnore: [balanceSpec, /public-smoke/], use: { ...devices['Desktop Chrome'], channel, viewport: { width: 768, height: 1024 } } },
    { name: 'mobile-360', testIgnore: [balanceSpec, /public-smoke/], use: { ...devices['Desktop Chrome'], channel, viewport: { width: 360, height: 740 }, hasTouch: true } },
    { name: 'desktop-1920', testMatch: layoutSpecs, use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1920, height: 1080 } } },
    { name: 'desktop-1440', testMatch: [layoutSpecs, balanceSpec], use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1440, height: 900 } } },
    { name: 'laptop-1024', testMatch: layoutSpecs, use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1024, height: 768 } } },
    { name: 'mobile-390', testMatch: layoutSpecs, use: { ...devices['Desktop Chrome'], channel, viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: [appServer(APP_PORT, { ...validEnv }), ...negServers],
})
