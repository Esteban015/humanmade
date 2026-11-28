import { test } from '@playwright/test'
import { ACCOUNTS } from '../support/env'
import { installRpcSeam } from '../support/rpc-mock'
import { installWalletMock } from '../support/wallet-mock'

// Capturas de INC4A-QA-06: logo y header a 1180, 1200, 1263 y 1264 tras corregir D-4A-08.
// Sobrescribe solo logo-* y header-conectado-1180 de r3. Uso: npx playwright test -c playwright.capture.config.ts capture/capture-r3b.spec.ts
const OUT = '../docs/qa/evidence/inc4a/r3'

for (const w of [1180, 1200, 1263, 1264] as const) {
  test(`r3b logo y header ${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 700 })
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await installRpcSeam(page, { balance: '199893692427' })
    await page.goto('/marketplace')
    await page.getByTestId('wallet-connect').click()
    await page.getByTestId('wallet-balance').waitFor({ timeout: 40_000 })
    await page.waitForTimeout(800)
    const r = await page.getByTestId('site-logo').evaluate((e: HTMLImageElement) => ({ src: e.currentSrc.split('/').pop(), w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height }))
    console.log('LOGO', w, JSON.stringify(r))
    await page.screenshot({ path: `${OUT}/logo-${w}.png`, clip: { x: 0, y: 0, width: 420, height: 90 } })
    if (w === 1180) await page.screenshot({ path: `${OUT}/header-conectado-1180.png`, clip: { x: 0, y: 0, width: w, height: 160 } })
    else await page.screenshot({ path: `${OUT}/header-conectado-${w}.png`, clip: { x: 0, y: 0, width: w, height: 160 } })
  })
}
