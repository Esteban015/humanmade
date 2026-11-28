import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS, DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock, signCount } from '../support/wallet-mock'
import { buy, openWork } from '../support/flow'

// Detalle de obra y tarjetas (plan S4A-D-*, S4A-M-*, UX-03, obra 1 no comprable).
test.describe('Detalle y tarjetas (INC4A)', () => {
  test('S4A-D-01 [REAL] detalle obra 2: resumen y CTA arriba; tecnicos en <details> cerrados con hashes e ids', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.workId))
    await expect(page.getByTestId('work-summary')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('work-cta-acquire')).toHaveText('Licenciar esta obra')
    await expect(page.getByTestId('work-summary').getByRole('heading', { level: 1 })).toHaveCount(1)
    const details = page.getByTestId('tech-details').locator('details')
    expect(await details.count()).toBeGreaterThanOrEqual(4)
    for (let i = 0; i < (await details.count()); i++) expect(await details.nth(i).getAttribute('open'), `details ${i} cerrado`).toBeNull()
    await expect(page.getByTestId('work-image-fallback')).toBeVisible() // obra 2 sin imagen
    await expect(page.getByTestId('work-summary')).toContainText('Demostración')
    await page.getByTestId('tech-details').locator('summary', { hasText: 'JSON canónico' }).click()
    await expect(page.getByTestId('terms-json')).toContainText('"version"')
  })

  test('S4A-M-02 [REAL] marketplace: obra 1 «Prueba técnica» con CTA de evidencia; obra 2 «Demostración» con «Ver y licenciar»; precio 10 XLM', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.marketplace)
    const c1 = page.locator('[data-testid="listing-card"][data-work-id="1"]')
    const c2 = page.locator('[data-testid="listing-card"][data-work-id="2"]')
    await expect(c2).toBeVisible({ timeout: 30_000 })
    // Inc 4B: la obra 1 vive en «Evidencia técnica» (details cerrado); se abre para verla.
    await expect(page.getByTestId('available-listings').locator('[data-work-id="1"]')).toHaveCount(0)
    await expect(c1).toBeHidden()
    await page.getByTestId('technical-records').locator('summary').click()
    await expect(c1).toBeVisible()
    await expect(c1.getByTestId('listing-badge-kind')).toHaveText('Prueba técnica')
    await expect(c1.getByTestId('listing-cta')).toHaveText('Ver evidencia técnica')
    await expect(c2.getByTestId('listing-badge-kind')).toHaveText('Demostración')
    await expect(c2.getByTestId('listing-cta')).toHaveText('Ver y licenciar')
    await expect(c2.getByTestId('listing-price')).toHaveText('10 XLM')
    await expect(c2.getByTestId('listing-badge-status')).toHaveText('Activa')
    await expect(c2.getByTestId('listing-badge-ai-consent')).toHaveText('IA no permitida')
    for (const c of [c1, c2]) await expect(c.getByTestId('listing-fallback')).toBeVisible()
  })

  test('S4A-M-02b [REAL] obra 1 por ruta directa /obra/1 con wallet conectada: sin compra, sin aceptacion, sin firma', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.outsider })
    await page.goto(ROUTES.work(1))
    await expect(page.getByTestId('work-summary')).toContainText('Prueba técnica', { timeout: 30_000 })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-address')).toBeVisible()
    await expect(page.getByTestId('work-detail')).toContainText('no se puede licenciar')
    for (const id of ['buy-button', 'terms-accept', 'work-cta-acquire', 'pay-price']) await expect(page.getByTestId(id), id).toHaveCount(0)
    expect(await signCount(page)).toBe(0)
  })

  test('S4A-D-02 [MOCK] UX-03: con licencia existente no hay checkbox ni boton; si no hay licencia, existen', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { existingLicenseId: '5' })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('terms-accept')).toHaveCount(0)
    await expect(page.getByTestId('buy-button')).toHaveCount(0)
    await expect(page.getByTestId('work-summary')).toContainText('Ya tienes esta licencia')
    await expect(page.getByTestId('work-cta-acquire')).toHaveCount(0)
    await expect(page.getByTestId('work-summary').getByRole('link', { name: 'Ver la licencia' })).toHaveAttribute('href', '/licencia/5')
    expect(await signCount(page)).toBe(0)
  })

  test('S4A-D-02b [MOCK] UX-03: tras confirmar la compra desaparecen checkbox y boton; antes de conectar existen', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { hash: 'c'.repeat(64), licenseId: '3', getTransaction: ['SUCCESS'] })
    await expect(page.getByTestId('terms-accept')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('buy-button')).toBeVisible()
    await buy(page)
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('terms-accept')).toHaveCount(0)
    await expect(page.getByTestId('buy-button')).toHaveCount(0)
  })
})
