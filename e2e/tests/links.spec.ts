import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS, DEMO, EXPLORER } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { buy, openWork } from '../support/flow'

// Enlaces verificables (US-12; guia 12). Politica: solo https://stellar.expert/explorer/testnet/... (y la pagina de Varial, https://varialwallet.com/).

test.describe('Enlaces externos', () => {
  test('S3-L-01 todo <a> externo apunta a Stellar Expert testnet con target=_blank + rel noopener noreferrer', TAGS.real, async ({ page }) => {
    for (const route of [ROUTES.landing, ROUTES.marketplace, ROUTES.work(DEMO.workId), ROUTES.license(1)]) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const origin = new URL(page.url()).origin
      const links = await page.$$eval('a[href^="http"]', (as) =>
        as.map((a) => ({ href: (a as HTMLAnchorElement).href, target: a.getAttribute('target'), rel: a.getAttribute('rel') ?? '' })))
      for (const l of links.filter((x) => !x.href.startsWith(origin))) {
        expect(l.href, `${route}`).toMatch(/^https:\/\/stellar\.expert\/explorer\/testnet\/(tx\/[0-9a-f]{64}|contract\/C[A-Z2-7]{55}|account\/G[A-Z2-7]{55})$/)
        expect(l.target).toBe('_blank')
        expect(l.rel).toContain('noopener')
        expect(l.rel).toContain('noreferrer')
      }
    }
  })

  test('S3-L-02 hash invalido (mayusculas): se muestra como texto, sin enlace al explorador', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { hash: 'B'.repeat(64), send: 'THROW' })
    await buy(page)
    await expect(page.getByTestId('pending-banner')).toBeVisible()
    await expect(page.getByTestId('pending-banner').locator('a')).toHaveCount(0)
    await expect(page.getByTestId('pending-banner')).toContainText('B'.repeat(64))
  })

  test('S3-L-03 el enlace del recibo contiene exactamente el hash de la tx mostrada (TC-51/69)', TAGS.mock, async ({ page }) => {
    const hash = 'd1'.repeat(32)
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { hash })
    await buy(page)
    const cell = page.getByTestId('receipt-tx-link')
    await expect(cell).toBeVisible({ timeout: 30_000 })
    await expect(cell.getByRole('link')).toHaveAttribute('href', `${EXPLORER}/tx/${hash}`)
    await expect(cell).toContainText(hash)
  })
})
