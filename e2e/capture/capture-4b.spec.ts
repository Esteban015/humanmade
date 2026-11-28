import { test, type Page } from '@playwright/test'
import { ACCOUNTS } from '../support/env'
import { installRpcSeam } from '../support/rpc-mock'
import { installWalletMock } from '../support/wallet-mock'

// INC4B-QA-01: capturas del README (docs/assets/screenshots) y revision visual (docs/qa/evidence/inc4b).
// REAL = build de produccion servido con `vite preview` (sin banner MODO E2E, lectura real de testnet).
// MOCK = dev --mode e2e (wallet y RPC de escritura simulados; muestra el banner MODO E2E). No es parte de la suite.
// Uso: PREVIEW_URL=http://127.0.0.1:4173 E2E_APP_PORT=5300 npx playwright test -c playwright.capture.config.ts capture/capture-4b.spec.ts
const REAL = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173'
const SHOTS = '../docs/assets/screenshots'
const EVID = '../docs/qa/evidence/inc4b'

async function settle(page: Page) {
  await page.waitForLoadState('networkidle').catch(() => undefined)
  await page.evaluate(async () => { await Promise.all(Array.from(document.images).map((i) => (i.complete ? null : i.decode().catch(() => null)))) })
  await page.waitForTimeout(600)
}

test.describe('capturas README (1440, REAL sin banner)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })
  test('landing', async ({ page }) => {
    await page.goto(`${REAL}/`)
    await page.getByTestId('landing-featured').getByTestId('listing-card').first().waitFor({ timeout: 40_000 })
    await settle(page)
    await page.screenshot({ path: `${SHOTS}/landing.png`, fullPage: false })
  })
  test('marketplace', async ({ page }) => {
    await page.goto(`${REAL}/marketplace`)
    await page.getByTestId('available-listings').getByTestId('listing-card').first().waitFor({ timeout: 40_000 })
    await settle(page)
    await page.screenshot({ path: `${SHOTS}/marketplace.png`, fullPage: false })
  })
  test('work-detail obra 3', async ({ page }) => {
    await page.goto(`${REAL}/obra/3`)
    await page.getByTestId('work-detail').waitFor({ timeout: 40_000 })
    await settle(page)
    await page.screenshot({ path: `${SHOTS}/work-detail.png`, fullPage: false })
  })
  test('verify licencia 3', async ({ page }) => {
    await page.goto(`${REAL}/licencia/3`)
    await page.waitForTimeout(8000)
    await settle(page)
    await page.screenshot({ path: `${SHOTS}/verify.png`, fullPage: false })
  })
})

test.describe('captura purchase (1440, MOCK con banner)', () => {
  test.use({ viewport: { width: 1440, height: 900 } })
  test('purchase obra 3', async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await installRpcSeam(page, { balance: '199893692427' })
    await page.goto('/obra/3')
    await page.getByTestId('work-detail').waitFor({ timeout: 40_000 })
    await page.getByTestId('wallet-connect').click()
    await page.getByTestId('wallet-address').waitFor()
    await page.getByTestId('terms-verification').waitFor({ timeout: 40_000 })
    await page.waitForTimeout(3000)
    await page.getByTestId('terms-accept').check().catch(() => undefined)
    await settle(page)
    await page.getByTestId('buy-e2e-notice').evaluate((e) => { e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -110) }).catch(() => undefined)
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${SHOTS}/purchase.png`, fullPage: false })
  })
})

for (const w of [390, 1920] as const) {
  test(`revision visual marketplace ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 1080 })
    await page.goto(`${REAL}/marketplace`)
    await page.getByTestId('available-listings').getByTestId('listing-card').first().waitFor({ timeout: 40_000 })
    await settle(page)
    await page.screenshot({ path: `${EVID}/marketplace-REAL-${w}.png`, fullPage: true })
    await page.getByTestId('technical-records').locator('summary').click()
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${EVID}/marketplace-REAL-${w}-evidencia-abierta.png`, fullPage: true })
  })
}
