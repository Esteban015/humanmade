import { test } from '@playwright/test'
import { ACCOUNTS } from '../support/env'
import { installRpcSeam } from '../support/rpc-mock'
import { installWalletMock } from '../support/wallet-mock'

// D-4B-01: capturas del header con wallet conectada, fuente por defecto (Segoe en Windows) y fuente ancha (Verdana). No es parte de la suite.
// Uso: npx playwright test -c playwright.capture.config.ts capture/capture-header-crossfont.spec.ts
const OUT = '../docs/qa/evidence/inc4b/header-crossfont'
const WIDE = ":root{--font-sans: Verdana, 'DejaVu Sans', sans-serif !important}"

for (const w of [1280, 1440]) {
  for (const font of ['segoe', 'verdana']) {
    test(`header ${w} ${font}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 400 })
      await installWalletMock(page, { address: ACCOUNTS.buyer })
      await installRpcSeam(page, { balance: '199893692427' })
      await page.goto('/marketplace')
      await page.getByTestId('wallet-connect').click()
      await page.getByTestId('wallet-balance').waitFor({ timeout: 30_000 })
      if (font === 'verdana') await page.addStyleTag({ content: WIDE })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(600)
      await page.screenshot({ path: `${OUT}/header-${w}-${font}.png`, clip: { x: 0, y: 0, width: w, height: 200 } })
    })
  }
}
