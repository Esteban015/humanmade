import { test, expect, TAGS } from '../support/fixtures'
import { installWalletMock, signCount, signedXdrs } from '../support/wallet-mock'
import { ACCOUNTS, EXPLORER } from '../support/env'
import { simFixture } from '../support/rpc-mock'
import { buy, connectAndAccept, openWork } from '../support/flow'

// Compra (US-08..US-16). Todo [MOCK]: wallet mock + seam window.__HM_TEST_RPC__ (puerto de compra de PRUEBA:
// nada sale a la red, `sendTransaction` jamas se llama). Las lecturas de la obra (get_listing) son REALES de testnet.
// Los eventos de simulacion salen de fixtures REALES grabadas (scripts/qa/record-rpc-fixtures.mjs).
// NINGUN resultado de este spec es evidencia on-chain. La compra real firmada es S3-B-16 (fase manual).
//
// Oraculo comun a los fallos ANTES de firmar: signCount === 0, sin hash en pantalla, sin recibo.

const HASH = 'b'.repeat(64)
const simErr = (name: Parameters<typeof simFixture>[0]) => {
  const r = simFixture(name) as { error: string; events: string[] }
  return { error: r.error, events: r.events }
}

async function expectNoSignNoReceipt(page: import('@playwright/test').Page) {
  expect(await signCount(page)).toBe(0)
  await expect(page.getByTestId('receipt')).toHaveCount(0)
  await expect(page.getByTestId('pending-banner')).toHaveCount(0)
}

test.describe('Compra', () => {
  test.beforeEach(async ({ page }) => { await installWalletMock(page, { address: ACCOUNTS.buyer }) })

  test('S3-B-01 compra valida: firma, envio, SUCCESS y recibo con hash y enlace a Stellar Expert testnet', TAGS.mock, async ({ page, rpc }) => {
    await openWork(page, { hash: HASH, licenseId: '3', getTransaction: ['SUCCESS'] })
    await buy(page)
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'success', { timeout: 30_000 })
    await expect(page.getByTestId('receipt')).toBeVisible()
    await expect(page.getByTestId('license-id')).toHaveText('3')
    const link = page.getByTestId('receipt-tx-link').getByRole('link')
    await expect(link).toHaveAttribute('href', `${EXPLORER}/tx/${HASH}`)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', /noopener/)
    expect(await signCount(page)).toBe(1)
    expect(rpc.count('sendTransaction')).toBe(0) // el puerto de prueba no usa la red
    expect((await signedXdrs(page))[0]).toBe('MOCK-UNSIGNED-XDR') // marcador, no una tx real
    await expect(page.getByTestId('e2e-banner')).toBeVisible()
  })

  test('S3-B-02 firma cancelada (-4): mensaje neutro, sin hash, sin error rojo, reintentable', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer, signBehavior: 'cancel' })
    await openWork(page)
    await buy(page)
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'cancelled')
    await expect(page.getByTestId('buy-status')).toContainText('Cancelaste la firma')
    await expect(page.getByTestId('buy-error')).toHaveCount(0)
    await expect(page.getByTestId('receipt')).toHaveCount(0)
    await expect(page.getByTestId('pending-banner')).toHaveCount(0)
    await expect(page.getByTestId('buy-button')).toBeEnabled() // reintentable
  })

  test('S3-B-03 fondos insuficientes: #10 emitido por el SAC => "Fondos insuficientes", nunca "version" (guia 4.2)', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: simErr('purchase-insufficient-sac') })
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toHaveAttribute('data-kind', 'insufficient')
    await expect(err).toContainText('Fondos insuficientes')
    await expect(err).not.toContainText(/versi[oó]n/i)
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-04 precheck: balance < price + reserva => requerido vs disponible, sin simular ni firmar', TAGS.mock, async ({ page }) => {
    await openWork(page, { balance: '50000000' }) // 5 XLM < 10 XLM de precio
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toHaveAttribute('data-kind', 'insufficient')
    await expect(err).toContainText('tienes 5 XLM')
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-05 VersionMismatch #10 emitido por HumanMade => "version nueva de los terminos" (TC-62)', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: simErr('purchase-version-mismatch') })
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toHaveAttribute('data-kind', 'contract')
    await expect(err).toContainText('versión nueva de los términos')
    await expect(err).not.toContainText('Fondos insuficientes')
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-06 #10 sin diagnostic events => mensaje generico, nunca "version" por defecto', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: { error: 'HostError: Error(Contract, #10)', events: [] } })
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toContainText('No se pudo completar la compra')
    await expect(err).not.toContainText(/versión nueva|Fondos insuficientes/)
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-07 PriceMismatch #11 => "El precio cambio" (solo alcanzable con fixture; QA-09)', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: simErr('purchase-price-mismatch') })
    await buy(page)
    await expect(page.getByTestId('buy-error')).toContainText('El precio cambió')
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-08 TermsHashMismatch #12 => alerta de integridad y recarga (QA-09)', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: simErr('purchase-hash-mismatch') })
    await buy(page)
    await expect(page.getByTestId('buy-error')).toContainText('Los términos no coinciden')
    await expect(page.getByTestId('buy-error')).toContainText('recarga')
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-09 AlreadyLicensed: find_license existente => "Ya tienes esta licencia", sin firmar ni boton Comprar', TAGS.mock, async ({ page }) => {
    await openWork(page, { existingLicenseId: '5' })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('receipt')).toContainText('Ya tienes esta licencia')
    await expect(page.getByTestId('license-id')).toHaveText('5')
    await expect(page.getByTestId('buy-button')).toHaveCount(0)
    expect(await signCount(page)).toBe(0)
  })

  test('S3-B-09b BUG-UI-02 re-entrada (SPA, tras comprar en la sesion) con licenseHash: el recibo muestra el hash (MOCK) con enlace, no "no disponible"', TAGS.mock, async ({ page }) => {
    // El puerto MOCK solo conoce la licencia comprada en la sesion (getLicense falla tras recargar), por eso la re-entrada
    // se provoca con navegacion SPA (desmontar y remontar el panel), no con page.reload().
    const H = 'c'.repeat(64)
    await openWork(page, { hash: HASH, licenseId: '3', getTransaction: ['SUCCESS'], licenseHash: { status: 'found', hash: H } })
    await buy(page)
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'success', { timeout: 30_000 })
    const spa = (to: string) => page.evaluate((u) => { history.pushState(null, '', u); window.dispatchEvent(new PopStateEvent('popstate')) }, to)
    await spa('/marketplace')
    await expect(page.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeVisible()
    await spa('/obra/2')
    await expect(page.getByTestId('receipt')).toContainText('Ya tienes esta licencia', { timeout: 30_000 })
    await expect(page.getByTestId('receipt-tx-link').getByRole('link')).toHaveAttribute('href', `${EXPLORER}/tx/${H}`, { timeout: 30_000 })
    await expect(page.getByTestId('receipt')).not.toContainText('no está disponible')
    await expect(page.getByTestId('e2e-banner')).toBeVisible() // rotulo MOCK de la pagina; el recibo no lleva marca propia
    expect(await signCount(page)).toBe(1) // solo la compra inicial; la re-entrada no firma
  })

  test('S3-B-09c BUG-UI-02 re-entrada tras recargar (el puerto MOCK no lee la licencia): sin enlace y "no esta disponible"; nunca se fabrica un hash (out-of-retention: solo Vitest)', TAGS.mock, async ({ page }) => {
    await openWork(page, { existingLicenseId: '5', licenseHash: { status: 'out_of_retention' } })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('receipt')).toContainText('no está disponible')
    await expect(page.getByTestId('receipt-tx-link').getByRole('link')).toHaveCount(0)
  })

  test('S3-B-01b BUG-UI-01 el saldo del encabezado se refresca tras la compra confirmada (seam: balance cambia entre lecturas)', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, licenseId: '3', getTransaction: ['SUCCESS'], balance: '10000000000' })
    await connectAndAccept(page)
    const bal = page.locator('.wallet__bal').first()
    await expect(bal).toContainText(/1D?000/, { timeout: 30_000 })
    const before = (await bal.textContent()) ?? ''
    // La proxima lectura de saldo devuelve 989 XLM (se relee el seam en cada llamada). Es un MOCK.
    await page.evaluate(() => { (window as any).__HM_TEST_RPC__.balance = '9890000000' })
    await page.getByTestId('buy-button').click()
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'success', { timeout: 30_000 })
    await expect(bal).toContainText(/989/, { timeout: 15_000 })
    expect(((await bal.textContent()) ?? '')).not.toBe(before)
  })

  test('S3-B-10 SelfPurchase #9 (simulacion) => "No puedes comprar tu propia obra"', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: simErr('purchase-self') })
    await buy(page)
    await expect(page.getByTestId('buy-error')).toContainText('No puedes comprar tu propia obra')
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-10b la cuenta titular (creator) ve la compra bloqueada por ser titular, sin firmar', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.creator })
    await openWork(page)
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('buy-blocked')).toContainText('titular')
    await expect(page.getByTestId('buy-button')).toBeDisabled()
    expect(await signCount(page)).toBe(0)
  })

  test('S3-B-11 doble clic en Comprar: una sola llamada a signTransaction (TC-53)', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, getTransaction: ['NOT_FOUND', 'NOT_FOUND', 'SUCCESS'] })
    await connectAndAccept(page)
    const btn = page.getByTestId('buy-button')
    await expect(btn).toBeEnabled()
    await btn.evaluate((b: HTMLElement) => { b.click(); b.click() })
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'success', { timeout: 30_000 })
    expect(await signCount(page)).toBe(1)
  })

  for (const [code, re] of [
    ['txBAD_SEQ', /venció o quedó desfasada/],
    ['txTOO_LATE', /venció o quedó desfasada/],
    ['txINSUFFICIENT_FEE', /congestionada/],
    ['txMALFORMED', /rechazó el envío \(txMALFORMED\)/],
  ] as const) {
    test(`S3-B-12 sendTransaction rechazado ${code}: mensaje claro, sin recibo ni licencia`, TAGS.mock, async ({ page }) => {
      await openWork(page, { send: `ERROR:${code}`, hash: HASH })
      await buy(page)
      const err = page.getByTestId('buy-error')
      await expect(err).toHaveAttribute('data-kind', 'send_rejected')
      await expect(err).toContainText(re)
      await expect(page.getByTestId('receipt')).toHaveCount(0)
    })
  }

  test('S3-B-12b TRY_AGAIN_LATER persistente => estado desconocido, sin segunda firma ni recibo', TAGS.mock, async ({ page }) => {
    test.setTimeout(90_000)
    await openWork(page, { send: 'TRY_AGAIN_LATER', hash: HASH })
    await buy(page)
    await expect(page.getByTestId('buy-status')).toHaveAttribute('data-state', 'pending', { timeout: 30_000 })
    await expect(page.getByTestId('pending-banner')).toContainText('No vuelvas a pagar')
    expect(await signCount(page)).toBe(1) // reenvio del MISMO XDR firmado, sin firmar de nuevo
    await expect(page.getByTestId('receipt')).toHaveCount(0)
  })

  test('S3-B-13 tx incluida y FAILED: "se registro pero fallo", hash y enlace, sin licencia', TAGS.mock, async ({ page }) => {
    await openWork(page, { hash: HASH, getTransaction: ['FAILED'] })
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toHaveAttribute('data-kind', 'tx_failed')
    await expect(err).toContainText('se registró pero falló')
    await expect(err.getByRole('link')).toHaveAttribute('href', `${EXPLORER}/tx/${HASH}`)
    await expect(page.getByTestId('receipt')).toHaveCount(0)
  })

  test('S3-B-14 cuenta sin fondear: "Fondeala con Friendbot" (no es error del contrato)', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: 'no_account' })
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toHaveAttribute('data-kind', 'account_missing')
    await expect(err).toContainText('Friendbot')
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-14b error de RPC en la simulacion: no firma ni cobra', TAGS.mock, async ({ page }) => {
    await openWork(page, { simulation: 'rpc_error' })
    await buy(page)
    await expect(page.getByTestId('buy-error')).toHaveAttribute('data-kind', 'sim_rpc')
    await expectNoSignNoReceipt(page)
  })

  test('S3-B-15 error generico de wallet (-1) al firmar: "La wallet no pudo firmar", reintentable, sin hash', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer, signBehavior: 'error' })
    await openWork(page)
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toHaveAttribute('data-kind', 'wallet_error')
    await expect(err).toContainText('La wallet no pudo firmar')
    await expect(err.getByRole('link')).toHaveCount(0)
    await expect(page.getByTestId('buy-button')).toBeEnabled()
  })
})
