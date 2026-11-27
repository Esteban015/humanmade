import { test, expect, TAGS, hasHorizontalOverflow } from '../support/fixtures'
import { ACCOUNTS, DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { connectAndAccept, openWork } from '../support/flow'

// Responsive: este spec corre en los 3 proyectos (mobile-360, tablet-768, desktop-1280).
// Oraculo: sin scroll horizontal, contenido principal visible, controles dentro del viewport.

test.describe('Responsive', () => {
  for (const [id, name, route] of [
    ['S3-RS-01', 'landing', ROUTES.landing],
    ['S3-RS-02', 'marketplace', ROUTES.marketplace],
    ['S3-RS-03', 'detalle de la obra 2', ROUTES.work(DEMO.workId)],
  ] as const) {
    test(`${id} ${name} sin desborde horizontal y legible`, TAGS.real, async ({ page }, info) => {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('heading').first()).toBeVisible()
      expect(await hasHorizontalOverflow(page), `${info.project.name} ${route}`).toBe(false)
      const w = page.viewportSize()!.width
      const tooWide = await page.$$eval('button, a, input', (els, vw) =>
        els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1 }).length, w)
      expect(tooWide, 'controles fuera del viewport').toBe(0)
      await page.screenshot({ path: `test-results/${id}-${info.project.name}.png`, fullPage: true })
    })
  }

  test('S3-RS-04 el flujo de compra es operable en el viewport: boton Comprar visible y sin desborde', TAGS.mock, async ({ page }, info) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { hash: 'f'.repeat(64) })
    await connectAndAccept(page)
    const btn = page.getByTestId('buy-button')
    await btn.scrollIntoViewIfNeeded()
    await expect(btn).toBeVisible()
    await expect(btn).toBeEnabled()
    const box = (await btn.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1)
    expect(await hasHorizontalOverflow(page), `${info.project.name}`).toBe(false)
  })
})
