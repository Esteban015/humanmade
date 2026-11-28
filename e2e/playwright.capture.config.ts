import { defineConfig, devices } from '@playwright/test'
import { APP_URL, APP_PORT, validEnv } from './support/env'

// Solo para generar las capturas de evidencia de 4A (no es parte de la suite). Uso: npx playwright test -c playwright.capture.config.ts
const channel = process.env.E2E_CHANNEL ?? 'chrome'
export default defineConfig({
  testDir: './capture',
  outputDir: './test-results-capture',
  workers: 1,
  timeout: 120_000,
  reporter: [['list']],
  use: { baseURL: APP_URL, channel, headless: true, locale: 'es-AR' },
  projects: [{ name: 'capture', use: { ...devices['Desktop Chrome'], channel } }],
  webServer: {
    command: `npm --prefix ../app run dev -- --mode e2e --host 127.0.0.1 --port ${APP_PORT} --strictPort --bypass-lock`,
    url: APP_URL,
    reuseExistingServer: true,
    timeout: 180_000,
    env: { ...validEnv },
  },
})
