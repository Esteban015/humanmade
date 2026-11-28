import { test, expect, TAGS } from '../support/fixtures'
import { installWalletMock, signCount, signedXdrs, setWallet } from '../support/wallet-mock'
import { ACCOUNTS, RPC_HOST } from '../support/env'
import { ROUTES } from '../support/routes'
import { hmErrorEvents } from '../support/hm-events'
import { openPublish, fillRegister, registerToStep2, consentToStep3, randomFile } from '../support/flow'

// Flujo del creador: registrar -> consentir -> publicar (US-02..US-05). Todo [MOCK]: wallet mock + puerto de
// publicacion de prueba del seam (`__HM_TEST_RPC__.publish`). NINGUNA transaccion existe en la red; los hashes que se
// ven son del seam. El flujo real firmado es S3-R-05 (MANUAL-FREIGHTER). Archivos ALEATORIOS por corrida (QA-15).
// Los errores del contrato (#3, #5, #6, #17) se simulan con eventos SINTETICOS derivados de un fixture real (hm-events.ts).

const ERR = (code: number) => ({ error: `HostError: Error(Contract, #${code})`, events: hmErrorEvents(code) })

test.describe('Registro, consentimiento y publicacion', () => {
  test.beforeEach(async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.creator })
  })

  test('S3-R-01 SHA-256 local: el archivo no se sube (TC-71)', TAGS.mock, async ({ page, rpc }) => {
    const bodies: string[] = []
    const hosts = new Set<string>()
    page.on('request', (r) => {
      hosts.add(new URL(r.url()).host)
      bodies.push(r.postData() ?? '')
    })
    await openPublish(page)
    const f = await registerToStep2(page)
    expect(bodies.filter((b) => b.includes(f.marker) || b.includes(f.buffer.toString('base64')))).toHaveLength(0)
    // Solo el propio servidor y la RPC de testnet (nada de hosts de subida).
    expect([...hosts].filter((h) => !h.startsWith('127.0.0.1') && h !== RPC_HOST)).toEqual([])
    void rpc
  })

  test('S3-R-02 registrar con firma OK: obra registrada y hash de tx visibles', TAGS.mock, async ({ page }) => {
    await openPublish(page, { workId: '7', hash: { register: 'a'.repeat(64) } })
    await registerToStep2(page)
    await expect(page.getByTestId('consent-form')).toContainText('7')
    await expect(page.getByTestId('tx-register')).toContainText('a'.repeat(64).slice(0, 6))
    expect(await signCount(page)).toBe(1)
  })

  test('S3-R-02b BUG-UI-01 el saldo del encabezado se refresca tras register_work confirmado (seam: balance cambia entre lecturas)', TAGS.mock, async ({ page }) => {
    await openPublish(page, { workId: '7' }, { balance: '10000000000' })
    const bal = page.locator('.wallet__bal').first()
    await expect(bal).toContainText(/1D?000/, { timeout: 30_000 })
    await page.evaluate(() => { (window as any).__HM_TEST_RPC__.balance = '9995000000' })
    await registerToStep2(page)
    await expect(bal).toContainText(/999/, { timeout: 15_000 })
  })

  test('S3-R-03 DuplicateContent #3: mensaje claro, sin hash ni cobro (TC-74a)', TAGS.mock, async ({ page }) => {
    await openPublish(page, { simulation: { register: ERR(3) }, existingWorkId: '5' })
    await fillRegister(page)
    await expect(page.getByTestId('publish-error')).toContainText('Ya registraste este archivo')
    await expect(page.getByTestId('publish-duplicate')).toContainText(/5/)
    await expect(page.getByTestId('publish-duplicate').getByRole('link')).toHaveAttribute('href', '/obra/5')
    await expect(page.getByTestId('publish-txlog')).toHaveCount(0)
    expect(await signCount(page)).toBe(0)
  })

  test('S3-R-04 limites en bytes: titulo 101 bytes, descripcion 281, multibyte; valida antes de simular (#14)', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    const f = randomFile()
    await page.getByTestId('register-file').setInputFiles({ name: f.name, mimeType: f.mimeType, buffer: f.buffer })
    await expect(page.getByTestId('register-hash')).toBeVisible()
    const submit = page.getByTestId('register-submit')
    const title = page.getByTestId('register-title')
    const desc = page.getByTestId('register-description')
    await title.fill('a'.repeat(100))
    await expect(submit).toBeEnabled()
    await title.fill('a'.repeat(101))
    await expect(page.getByTestId('register-title-error')).toBeVisible()
    await expect(submit).toBeDisabled()
    await title.fill('ñ'.repeat(50)) // 100 bytes UTF-8: valido
    await expect(page.getByTestId('register-title-error')).toHaveCount(0)
    await expect(submit).toBeEnabled()
    await title.fill('ñ'.repeat(51)) // 102 bytes: invalido aunque tenga 51 caracteres
    await expect(page.getByTestId('register-title-error')).toBeVisible()
    await expect(submit).toBeDisabled()
    await title.fill('ok')
    await desc.fill('b'.repeat(280))
    await expect(submit).toBeEnabled()
    await desc.fill('b'.repeat(281))
    await expect(page.getByTestId('register-description-error')).toBeVisible()
    await expect(submit).toBeDisabled()
    await desc.fill('€'.repeat(94)) // 282 bytes
    await expect(page.getByTestId('register-description-error')).toBeVisible()
    expect(await signCount(page)).toBe(0)
  })

  test('S3-C-01 consentir deshabilitado sin declarar derechos ni elegir IA (TC-73a)', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await registerToStep2(page)
    const submit = page.getByTestId('consent-submit')
    await expect(submit).toBeDisabled()
    await page.getByTestId('consent-rights').check()
    await expect(submit).toBeDisabled() // sin valor de IA preseleccionado
    await expect(page.getByTestId('consent-ai-yes')).not.toBeChecked()
    await expect(page.getByTestId('consent-ai-no')).not.toBeChecked()
    await page.getByTestId('consent-ai-no').check()
    await expect(submit).toBeEnabled()
    await page.getByTestId('consent-rights').uncheck()
    await expect(submit).toBeDisabled()
  })

  test('S3-C-02 avisos US-17 visibles: "un hash no prueba autoria" y los otros dos (TC-52/70)', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await registerToStep2(page)
    await expect(page.getByTestId('authorship-notice')).toContainText(/declarada por ti, no verificada/)
    await expect(page.getByTestId('authorship-notice')).toContainText(/huella SHA-256 solo prueba/)
    // Aviso global del pie de pagina: "Un hash no prueba autoria."
    await expect(page.getByRole('contentinfo')).toContainText(/Un hash no prueba autor/i)
    // Detalle de obra: autoria declarada, no verificada ni certificada.
    await page.goto(ROUTES.work(2))
    await expect(page.getByTestId('work-detail')).toContainText(/Autor.a declarada por el titular/)
  })

  test('S3-C-03 ConsentRequired #5 mapeado: "Debes declarar que tienes los derechos..."', TAGS.mock, async ({ page }) => {
    await openPublish(page, { simulation: { consent: ERR(5) } })
    await registerToStep2(page)
    await page.getByTestId('consent-rights').check()
    await page.getByTestId('consent-ai-yes').check()
    await page.getByTestId('consent-submit').click()
    await expect(page.getByTestId('publish-error')).toContainText('Debes declarar que tienes los derechos')
    expect(await signCount(page)).toBe(1) // solo la del registro
  })

  test('S3-P-01 precio 0, vacio, negativo y no numerico rechazados antes de firmar (TC-42/43)', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await registerToStep2(page)
    await consentToStep3(page)
    const before = await signCount(page)
    const price = page.getByTestId('publish-price')
    const submit = page.getByTestId('publish-submit')
    await expect(submit).toBeDisabled() // vacio
    for (const bad of ['0', '0.0000000', '-1', 'abc', '1e3', '1,5.2', '0.00000001', '1000001']) {
      await price.fill(bad)
      await expect(page.getByTestId('publish-price-error'), `precio "${bad}"`).toBeVisible()
      await expect(submit, `precio "${bad}"`).toBeDisabled()
    }
    await price.fill('')
    await expect(submit).toBeDisabled()
    expect(await signCount(page)).toBe(before)
  })

  test('S3-P-02 publicar usa hm-license-template-1, valida su sha256 y expected_version = current_version + 1', TAGS.mock, async ({ page }) => {
    const templateReqs: string[] = []
    page.on('request', (r) => { if (/hm-license-template/.test(r.url())) templateReqs.push(new URL(r.url()).pathname) })
    await openPublish(page, { workId: '9' })
    await registerToStep2(page)
    await consentToStep3(page)
    await page.getByTestId('publish-price').fill('12.5')
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await expect(page.getByTestId('terms-preview')).toContainText(/versi.n 1/i) // current_version 0 -> 1
    await expect(page.getByTestId('terms-price')).toContainText('125000000 stroops')
    await expect(page.getByTestId('terms-hash')).toHaveText(/^[0-9a-f]{64}$/)
    await expect(page.getByTestId('terms-json')).toContainText('"version"')
    expect(templateReqs.every((p) => p === '/terms/hm-license-template-1.md')).toBe(true)
    expect(templateReqs.length).toBeGreaterThan(0)
    await page.getByTestId('publish-confirm').check()
    await page.getByTestId('publish-submit').click()
    await expect(page.getByTestId('publish-done')).toBeVisible({ timeout: 30_000 })
    const rb = page.getByTestId('publish-readback')
    await expect(rb).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await expect(rb).toContainText('12,5') // precio leido de vuelta
    await expect(page.getByTestId('publish-done')).toContainText(/MOCK/)
    await expect(page.getByTestId('tx-publish')).toBeVisible()
    expect((await signedXdrs(page)).length).toBe(3) // register + consent + publish
  })

  test('S3-P-03 NotOwner #6: "Conecta la cuenta titular"', TAGS.mock, async ({ page }) => {
    await openPublish(page, { simulation: { publish: ERR(6) } })
    await registerToStep2(page)
    await consentToStep3(page)
    await page.getByTestId('publish-price').fill('5')
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await page.getByTestId('publish-confirm').check()
    await page.getByTestId('publish-submit').click()
    await expect(page.getByTestId('publish-error')).toContainText('Conecta la cuenta titular')
    await expect(page.getByTestId('publish-done')).toHaveCount(0)
  })

  test('S3-P-04 StaleVersion #17: "Recarga y vuelve a publicar"', TAGS.mock, async ({ page }) => {
    await openPublish(page, { simulation: { publish: ERR(17) } })
    await registerToStep2(page)
    await consentToStep3(page)
    await page.getByTestId('publish-price').fill('5')
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await page.getByTestId('publish-confirm').check()
    await page.getByTestId('publish-submit').click()
    await expect(page.getByTestId('publish-error')).toContainText('Recarga y vuelve a publicar')
    await expect(page.getByTestId('publish-stale')).toBeVisible() // pide reconfirmar
    await expect(page.getByTestId('publish-confirm')).not.toBeChecked()
  })

  test('S3-P-05 obra registrada y no publicada no aparece en el marketplace (TC-73b)', TAGS.mock, async ({ page }) => {
    // Cobertura PARCIAL: el puerto de prueba no escribe en la cadena real, asi que el marketplace (lectura REAL) nunca
    // contiene la obra mock. Se verifica (a) que el puerto mock devuelve "sin listing" antes de publicar (la UI llega al
    // paso 3 sin readback) y (b) que el marketplace real no lista el id mock. La prueba de extremo a extremo es S3-R-05.
    await openPublish(page, { workId: '777' })
    await registerToStep2(page)
    await consentToStep3(page)
    await expect(page.getByTestId('publish-done')).toHaveCount(0) // sin terminos no hay "publicada"
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('[data-testid="listing-card"][data-work-id="777"]')).toHaveCount(0)
  })

  test('S3-W-07 signerAddress distinto del conectado: se aborta antes de enviar (SEC C6)', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await setWallet(page, { signerAddress: ACCOUNTS.outsider })
    await fillRegister(page)
    await expect(page.getByTestId('publish-error')).toContainText('firmó con una cuenta distinta')
    await expect(page.getByTestId('publish-txlog')).toHaveCount(0)
    await expect(page.getByTestId('consent-form')).toHaveCount(0)
  })
})
