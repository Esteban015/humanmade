import { test } from '@playwright/test'
import { ACCOUNTS } from '../support/env'
import { installRpcSeam } from '../support/rpc-mock'
import { installWalletMock } from '../support/wallet-mock'

// Capturas de la ronda 3 (INC4A-QA-05): header con la wallet conectada en los anchos afectados por D-4A-06.
// Carpeta NUEVA (no pisa las capturas anteriores). Uso: npx playwright test -c playwright.capture.config.ts capture/capture-r3.spec.ts
const OUT = '../docs/qa/evidence/inc4a/r3'
const REAL = '199893692427' // 19989,3692427 XLM (mayor saldo realista visto en testnet)
const EXTREME = '9999999999999999' // 999999999,9999999 XLM

for (const [w, h] of [[960, 700], [1024, 700], [1180, 700], [1264, 700], [1280, 700], [1440, 700], [1920, 700]] as const) {
  test(`r3 header conectado ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h })
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await installRpcSeam(page, { balance: REAL })
    await page.goto('/marketplace')
    await page.getByTestId('wallet-connect').click()
    await page.getByTestId('wallet-balance').waitFor({ timeout: 40_000 })
    await page.waitForTimeout(800)
    await page.screenshot({ path: `${OUT}/header-conectado-${w}.png`, clip: { x: 0, y: 0, width: w, height: 160 } })
    await page.screenshot({ path: `${OUT}/pagina-conectado-${w}.png` })
  })
}

test('r3 verificador abierto 1280 y 1024 (conectado)', async ({ page }) => {
  for (const w of [1024, 1280]) {
    await page.setViewportSize({ width: w, height: 700 })
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await installRpcSeam(page, { balance: REAL })
    await page.goto('/marketplace')
    await page.getByTestId('wallet-connect').click()
    await page.getByTestId('wallet-balance').waitFor({ timeout: 40_000 })
    await page.getByTestId('verify-toggle').click()
    await page.getByTestId('verify-input').waitFor()
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${OUT}/verificador-abierto-conectado-${w}.png`, clip: { x: 0, y: 0, width: w, height: 260 } })
  }
})

for (const w of [972, 1280]) {
  test(`r3 saldo extremo ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 700 })
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await installRpcSeam(page, { balance: EXTREME })
    await page.goto('/marketplace')
    await page.getByTestId('wallet-connect').click()
    await page.getByTestId('wallet-balance').waitFor({ timeout: 40_000 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${OUT}/header-saldo-extremo-${w}.png`, clip: { x: 0, y: 0, width: w, height: 160 } })
  })
}

test('r3 saldo extremo 960 (solape residual D-4A-07)', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 700 })
  await installWalletMock(page, { address: ACCOUNTS.buyer })
  await installRpcSeam(page, { balance: EXTREME })
  await page.goto('/marketplace')
  await page.getByTestId('wallet-connect').click()
  await page.getByTestId('wallet-balance').waitFor({ timeout: 40_000 })
  await page.waitForTimeout(500)
  await page.screenshot({ path: `${OUT}/header-saldo-extremo-960.png`, clip: { x: 0, y: 0, width: 960, height: 160 } })
})

for (const w of [1024, 1440]) {
  test(`r3 header sin wallet ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 700 })
    await page.goto('/marketplace')
    await page.getByTestId('wallet-connect').waitFor()
    await page.waitForTimeout(800)
    await page.screenshot({ path: `${OUT}/header-sin-wallet-${w}.png`, clip: { x: 0, y: 0, width: w, height: 160 } })
  })
}
