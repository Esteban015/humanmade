import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS, PASSPHRASE } from '../support/env'
import { ROUTES } from '../support/routes'
import { connectAndAccept, openWork } from '../support/flow'
import { installWalletMock, setWallet, signCount, touchCount } from '../support/wallet-mock'

// Wallet (US-01, US-06). Los [MOCK] usan el seam window.__HM_TEST_WALLET__ (solo `vite --mode e2e`).
const STANDALONE = 'Standalone Network ; February 2017'

test.describe('Wallet', () => {
  test('S3-W-01 wallet no instalada: aviso de instalacion, sin error rojo', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { installed: false })
    await page.goto(ROUTES.marketplace)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-install-hint')).toBeVisible()
    await expect(page.getByTestId('wallet-install-hint')).toContainText(/Varial/)
    // Politica de enlaces externos: el unico enlace no-explorador permitido es la pagina de Varial.
    const a = page.getByTestId("wallet-install-hint").getByRole("link")
    await expect(a).toHaveAttribute("href", "https://varialwallet.com/")
    await expect(a).toHaveAttribute("target", "_blank")
    await expect(a).toHaveAttribute("rel", /noopener/)
    await expect(page.getByTestId("wallet-install-hint")).not.toContainText(/^Freighter/)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('S3-W-02 conectada: direccion abreviada y red Testnet visibles', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await page.goto(ROUTES.marketplace)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-address')).toContainText(ACCOUNTS.buyer.slice(0, 4))
    await expect(page.getByTestId('wallet-address')).not.toContainText(ACCOUNTS.buyer) // abreviada
    await expect(page.getByTestId('wallet-status')).toContainText(/Testnet/i) // 4A: ahora sr-only (texto para lectores de pantalla)
    await expect(page.getByTestId('network-badge')).toBeVisible() // 4A: la insignia visible de red es network-badge
    await expect(page.getByTestId('network-badge')).toContainText('Testnet')
  })

  test('S3-W-03 red incorrecta: bloquea escrituras e indica cambiar a Testnet (TC-66)', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { networkPassphrase: STANDALONE })
    await page.goto(ROUTES.work(2))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-network-warning')).toContainText(/Testnet/i)
    await expect(page.getByTestId('buy-button')).toBeDisabled()
    expect(await signCount(page)).toBe(0)
  })

  test('S3-W-04 cambio de cuenta: deshabilita la compra y limpia el estado de la cuenta', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await page.goto(ROUTES.work(2))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await page.getByTestId('wallet-connect').click()
    await page.getByTestId('terms-accept').check()
    await expect(page.getByTestId('buy-button')).toBeEnabled()
    await setWallet(page, { address: ACCOUNTS.outsider })
    await expect(page.getByTestId('wallet-address')).toContainText(ACCOUNTS.outsider.slice(0, 4), { timeout: 20_000 })
    await expect(page.getByTestId('terms-accept')).not.toBeChecked() // la aceptacion previa no se hereda
    await expect(page.getByTestId('buy-button')).toBeDisabled()
  })

  test('S3-W-05 cambio de red en sesion: bloquea y avisa; volver a Testnet rehabilita', TAGS.mock, async ({ page }) => {
    await installWalletMock(page)
    await page.goto(ROUTES.work(2))
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-address')).toBeVisible()
    await setWallet(page, { networkPassphrase: STANDALONE })
    await expect(page.getByTestId('wallet-network-warning')).toBeVisible({ timeout: 20_000 })
    await setWallet(page, { networkPassphrase: PASSPHRASE })
    await expect(page.getByTestId('wallet-network-warning')).toHaveCount(0, { timeout: 20_000 })
  })

  test('S3-W-06 la wallet solo se consulta por gesto del usuario, nunca al cargar', TAGS.mock, async ({ page }) => {
    await installWalletMock(page)
    await page.goto(ROUTES.marketplace)
    await page.waitForLoadState('networkidle')
    expect(await touchCount(page)).toBe(0)
    await page.getByTestId('wallet-connect').click()
    await expect.poll(() => touchCount(page)).toBeGreaterThan(0)
  })

  test('S3-W-07 signerAddress distinto del comprador: se aborta antes de enviar (SEC C6)', TAGS.mock, async ({ page, rpc }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page)
    await connectAndAccept(page)
    await setWallet(page, { signerAddress: ACCOUNTS.outsider })
    await page.getByTestId('buy-button').click()
    await expect(page.getByTestId('buy-error')).toContainText('firmó con una cuenta distinta', { timeout: 30_000 })
    await expect(page.getByTestId('receipt')).toHaveCount(0)
    await expect(page.getByTestId('pending-banner')).toHaveCount(0)
    expect(rpc.count('sendTransaction')).toBe(0)
  })

  test('S3-W-08 wallet instalada sin direccion disponible: mensaje accionable, Conectar sigue habilitado', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: undefined })
    await page.goto(ROUTES.marketplace)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByText(/permiso|No se pudo hablar con Varial/i).first()).toBeVisible()
    await expect(page.getByTestId('wallet-connect')).toBeEnabled()
    await expect(page.getByTestId('wallet-address')).toHaveCount(0)
  })

  test('S3-W-09 sin extension real ni seam: aviso de instalacion (Chrome sin Varial)', TAGS.real, async ({ page }) => {
    // Sin seam inyectado y sin extension. En dev-e2e el adaptador sin seam cae a la wallet real (Varial, no instalada).
    await page.goto(ROUTES.marketplace)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-install-hint')).toBeVisible()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
})
