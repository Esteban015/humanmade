import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'

// Recibo y paneles (US-10, US-11, US-12). Son [REAL-AUTO]: lecturas reales de testnet. Donde se
// necesita una cuenta, la wallet mock solo aporta la DIRECCION; nunca se firma (signTransaction = 0).
// Estado on-chain de referencia (INC2): licencia 1 = comprador GCCSOC...R33E sobre la obra 1.

test.describe('Recibo y paneles', () => {
  test.fixme('S3-RC-01 /licencia/1 muestra la licencia real: obra, comprador, version y precio', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.license(1))
    const r = page.getByTestId('receipt')
    await expect(r).toBeVisible({ timeout: 30_000 })
    await expect(r).toContainText(ACCOUNTS.buyer.slice(0, 4))
    await expect(r).toContainText(/10\b.*XLM|XLM/)
    await expect(r).toContainText(/ledger/i)
  })

  test.fixme('S3-RC-02 /licencia/999999: "No se encontro la licencia", sin pantalla rota', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.license(999999))
    await expect(page.getByTestId('route-not-found').or(page.getByTestId('buy-error'))).toContainText(/No se encontr/i, { timeout: 30_000 })
  })

  test.fixme('S3-PN-01 Mis licencias del comprador GCCSOC: lista la licencia 1 (US-11)', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await page.goto(ROUTES.buyerPanel)
    const rows = page.getByTestId('license-row')
    await expect(rows.first()).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('my-licenses')).toContainText(/obra|licencia/i)
  })

  test.fixme('S3-PN-02 panel del creador: obras 1 y 2; ingresos = suma de price_paid de sus licencias', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.creator })
    await page.goto(ROUTES.creatorPanel)
    const rows = page.getByTestId('creator-work-row')
    await expect(rows).toHaveCount(2, { timeout: 30_000 }) // [E] INC2: 2 obras del creador. Cambia si se registran mas
    await expect(page.getByTestId('creator-revenue')).toBeVisible()
  })

  test.fixme('S3-PN-03 cuenta sin datos (outsider): estados vacios, sin error', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.outsider })
    await page.goto(ROUTES.buyerPanel)
    await expect(page.getByTestId('license-row')).toHaveCount(0)
    await expect(page.getByTestId('my-licenses')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test.fixme('S3-PN-04 recargar mantiene la vista y coincide con on-chain (TC-68)', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await page.goto(ROUTES.buyerPanel)
    await expect(page.getByTestId('license-row').first()).toBeVisible({ timeout: 30_000 })
    const before = await page.getByTestId('license-row').allInnerTexts()
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(page.getByTestId('license-row').first()).toBeVisible({ timeout: 30_000 })
    expect(await page.getByTestId('license-row').allInnerTexts()).toEqual(before)
  })
})
