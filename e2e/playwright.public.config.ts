import { defineConfig } from '@playwright/test'
// Smoke publico (INC4B-QA-02): sin webServer, sin mocks. Requiere E2E_PUBLIC_URL. Excluido de la suite normal.
const channel = process.env.E2E_CHANNEL ?? 'chrome'
export default defineConfig({
  testDir: './tests',
  testMatch: /public-smoke\.spec\.ts/,
  outputDir: './test-results-public',
  workers: 1,
  retries: 0,
  timeout: 90_000,
  reporter: [['list']],
  use: { baseURL: process.env.E2E_PUBLIC_URL, channel, headless: true, locale: 'es-AR', viewport: { width: 1440, height: 900 } },
})
