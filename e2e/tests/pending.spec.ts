import { test, expect, TAGS } from '../support/fixtures'
import { installWalletMock, signCount } from '../support/wallet-mock'
import { ACCOUNTS } from '../support/env'
import { buy, openWork } from '../support/flow'

// Transaccion pendiente y re-entrada (guia 6, US-14/US-15). Todo [MOCK] (seam window.__HM_TEST_RPC__).
// Oraculo comun: mientras haya intencion pendiente no resuelta, no hay recibo ni segunda firma.
// localStorage de la intencion es comodidad; la fuente de verdad es find_license (10.4).

const HASH = 'c'.repeat(64)

test.describe('Transaccion pendiente', () => {
  test.beforeEach(async ({ page }) => { await installWalletMock(page, { address: ACCOUNTS.buyer }) })

  test('S3-N-01 timeout de polling (NOT_FOUND hasta agotar): "enviada pero sin confirmar, no vuelvas a pagar", sin recibo', TAGS.mock, async ({ page }) => {
    test.setTimeout(150_000)
    await openWork(page, { hash: HASH, getTransaction: ['NOT_FOUND'] })
    await buy(page)
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'pending')
    await expect(page.getByTestId('pending-banner')).toContainText('No vuelvas a pagar')
    // tras el timeout (90 s) pasa a "unknown": boton Consultar estado, sin recibo y sin poder recomprar
    await expect(page.getByRole('button', { name: 'Consultar estado' })).toBeVisible({ timeout: 110_000 })
    await expect(page.getByTestId('pending-banner')).toContainText('aún no se confirmó')
    await expect(page.getByTestId('receipt')).toHaveCount(0)
    await expect(page.getByTestId('buy-button')).toBeDisabled()
    expect(await signCount(page)).toBe(1)
  })

  test('S3-N-01b send con excepcion: estado desconocido, "Consultar estado" resuelve SUCCESS sin recompra', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, send: 'THROW', getTransaction: ['SUCCESS'], licenseId: '7' })
    await buy(page)
    await expect(page.getByTestId('pending-banner')).toContainText('No vuelvas a pagar')
    await expect(page.getByTestId('buy-button')).toBeDisabled()
    await expect(page.getByTestId('receipt')).toHaveCount(0)
    await page.getByRole('button', { name: 'Consultar estado' }).click()
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('license-id')).toHaveText('7')
    expect(await signCount(page)).toBe(1) // reanudacion, jamas segunda compra
  })

  test('S3-N-02 recarga con pendiente y SUCCESS: resuelve a recibo sin firmar de nuevo', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, send: 'THROW', getTransaction: ['SUCCESS'], licenseId: '8' })
    await buy(page)
    await expect(page.getByTestId('pending-banner')).toBeVisible()
    expect(await page.evaluate((h) => Object.keys(localStorage).some((k) => k.startsWith('hm:pending:') && localStorage.getItem(k)!.includes(h)), HASH)).toBe(true)
    await page.reload()
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('license-id')).toHaveText('8')
    expect(await signCount(page)).toBe(0) // pagina nueva: 0 firmas
    await expect(page.getByTestId('buy-button')).toHaveCount(0)
  })

  test('S3-N-03 recarga con NOT_FOUND antes de maxTime: sigue pendiente, sin segunda compra', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, send: 'THROW', getTransaction: ['NOT_FOUND'], latestLedgerCloseTime: Math.floor(Date.now() / 1000) })
    await buy(page)
    await expect(page.getByTestId('pending-banner')).toBeVisible()
    await page.reload()
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('pending-banner')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'pending')
    await expect(page.getByTestId('buy-button')).toBeDisabled()
    await expect(page.getByTestId('receipt')).toHaveCount(0)
    expect(await signCount(page)).toBe(0)
  })

  test('S3-N-04 NOT_FOUND con maxTime superado: expiro, se permite una compra nueva', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, send: 'THROW', getTransaction: ['NOT_FOUND'], latestLedgerCloseTime: 4_000_000_000 })
    await buy(page)
    await expect(page.getByTestId('pending-banner')).toBeVisible()
    await page.getByRole('button', { name: 'Consultar estado' }).click()
    await expect(page.getByTestId('pending-banner')).toHaveCount(0, { timeout: 30_000 })
    await expect(page.getByTestId('receipt')).toHaveCount(0)
    await expect(page.getByTestId('buy-button')).toBeEnabled()
    expect(await signCount(page)).toBe(1)
  })

  test('S3-N-05 localStorage vaciado: el panel de licencias sigue correcto desde on-chain (TC-68, QA-01)', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await page.goto('/panel/comprador')
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('license-row').first()).toBeVisible({ timeout: 30_000 })
    const ids = () => page.getByTestId('license-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-license-id')))
    const before = await ids()
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('license-row').first()).toBeVisible({ timeout: 30_000 })
    expect(await ids()).toEqual(before)
  })

  test('S3-N-06 hash de localStorage no verificable: el recibo lo rotula "sin verificar" y NO lo enlaza (I3-SEC-03)', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, send: 'THROW', getTransaction: ['NOT_FOUND'], latestLedgerCloseTime: Math.floor(Date.now() / 1000) })
    await buy(page)
    await expect(page.getByTestId('pending-banner')).toBeVisible()
    // Recarga: el contrato ya tiene la licencia (find_license devuelve id) pero getTransaction no confirma el hash.
    await page.addInitScript(() => { (window as any).__HM_TEST_RPC__ = { ...(window as any).__HM_TEST_RPC__, existingLicenseId: '9' } })
    await page.reload()
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('receipt-hash-unverified')).toBeVisible()
    await expect(page.getByTestId('receipt-hash-unverified')).toContainText(/sin verificar/i)
    await expect(page.getByTestId('receipt-tx-link').getByRole('link')).toHaveCount(0)
  })
})
