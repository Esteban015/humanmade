import { createHash } from 'node:crypto'
import { test, expect, TAGS } from '../support/fixtures'
import { DEMO, TEMPLATE_HASHES, ACCOUNTS } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'

// Detalle de obra y verificacion de terminos (US-07, US-08; guia §10.1, §14).

test.describe('Detalle y terminos', () => {
  test('S3-T-01 detalle real de la obra 2: titulo, creador, precio, alcance IA, version y declaracion (TC-56)', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.workId))
    const d = page.getByTestId('work-detail')
    await expect(d).toContainText(DEMO.title, { timeout: 30_000 })
    await expect(d).toContainText(DEMO.priceXlm)
    await expect(d).toContainText(ACCOUNTS.creator.slice(0, 4))
    await expect(d).toContainText(/Versión de términos\s*v?1/)
    // ai_training_allowed = false en terms v1: el alcance IA se muestra como NO permitido.
    await expect(page.getByTestId('terms-ai-scope')).toContainText(/no/i)
  })

  test('S3-T-02 la verificacion de terminos de la obra 2 coincide con el hash on-chain', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.workId))
    const v = page.getByTestId('terms-verification')
    await expect(v).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await expect(page.getByText(DEMO.termsHash, { exact: true }).first()).toBeVisible() // el hash on-chain esta visible en la pagina
  })

  test('S3-T-03 obra 1 (alterada por QA-D-01): la verificacion falla y el pago queda deshabilitado', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.outsider }) // solo direccion; no se firma
    await page.goto(ROUTES.work(DEMO.alteredWorkId))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'failed', { timeout: 30_000 })
    await expect(page.getByTestId('buy-button')).toBeDisabled()
  })

  test('S3-T-06 las plantillas servidas por la app conservan su SHA-256 normativo (guia §14.1)', TAGS.real, async ({ request }) => {
    for (const [file, expected] of Object.entries(TEMPLATE_HASHES)) {
      const res = await request.get(`/terms/${file}`)
      expect(res.status(), file).toBe(200)
      const got = createHash('sha256').update(await res.body()).digest('hex')
      expect(got, `${file} (si cambia: CRLF o edicion de bytes)`).toBe(expected)
    }
  })

  test('S3-T-04 sin aceptar, pago deshabilitado; aceptar habilita (TC-50)', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await page.goto(ROUTES.work(DEMO.workId))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-address')).toBeVisible()
    await expect(page.getByTestId('terms-accept')).not.toBeChecked()
    await expect(page.getByTestId('buy-button')).toBeDisabled()
    await page.getByTestId('terms-accept').check()
    await expect(page.getByTestId('buy-button')).toBeEnabled()
    await page.getByTestId('terms-accept').uncheck()
    await expect(page.getByTestId('buy-button')).toBeDisabled()
  })

  test('S3-T-05 la aceptacion muestra la version, el hash corto y el precio exactos (TC-41/50)', TAGS.mock, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.workId))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    const label = page.locator('label.check')
    await expect(label).toContainText('versión 1')
    await expect(label).toContainText(DEMO.termsHash.slice(0, 16))
    await expect(label).toContainText('10 XLM')
    await expect(page.getByText(DEMO.termsHash, { exact: true }).first()).toBeVisible() // hash completo visible
  })

  test.fixme('S3-T-07 aviso si work.consent_ai_training_allowed != terms.ai_training_allowed (guia 10.5)', TAGS.mock, async () => {
    // Requiere get_listing sintetico con consentimiento != terminos y verificacion que pase; se cubre con stubFns en una iteracion posterior.
  })

  test('S3-T-08 la obra alterada muestra el mismatch de terminos y deshabilita la aceptacion (guia 10.5)', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.alteredWorkId))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'failed', { timeout: 30_000 })
    await expect(page.getByTestId('buy-blocked')).toContainText('no coinciden')
    await expect(page.getByTestId('terms-accept')).toBeDisabled()
  })
})
