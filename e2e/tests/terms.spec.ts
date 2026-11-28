import { createHash } from 'node:crypto'
import { xdr } from '@stellar/stellar-sdk'
import { test, expect, TAGS } from '../support/fixtures'
import { decodeInvoke, listingScVal, readSimResult, sampleTerms, sampleWork } from '../support/rpc-mock'
import { DEMO, TEMPLATE_HASHES, ACCOUNTS, RPC_URL } from '../support/env'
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
    // 4A (UX-SPEC 4.4): la obra 1 no tiene PurchasePanel; «deshabilitado» pasa a «inexistente» (oráculo equivalente, más estricto).
    await expect(page.getByTestId('buy-button')).toHaveCount(0)
    await expect(page.getByTestId('terms-accept')).toHaveCount(0)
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

  test('S3-T-07 aviso si work.consent_ai_training_allowed != terms.ai_training_allowed (guia 10.5)', TAGS.mock, async ({ page, rpc }) => {
    // MOCK parcial: get_listing(2) se pide a la RPC REAL y se invierte SOLO el flag de consentimiento de `work` en la respuesta.
    const sym = (e: any) => e.key.sym?.toString()
    rpc.stub('simulateTransaction', async (params) => {
      const d = decodeInvoke(params?.transaction)
      if (d?.fn !== 'get_listing') return 'passthrough'
      const res = await fetch(RPC_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'simulateTransaction', params }) })
      const j = (await res.json()) as { result: { results: { xdr: string }[] } }
      const v: any = xdr.ScVal.fromXDR(j.result.results[0].xdr, 'base64')
      const work = v.map.find((e: any) => sym(e) === 'work')
      const flag = work.val.map.find((e: any) => sym(e) === 'consent_ai_training_allowed')
      flag.val = xdr.ScVal.scvBool(!flag.val.b)
      j.result.results[0].xdr = v.toXDR('base64')
      return j.result
    })
    await page.goto(ROUTES.work(DEMO.workId))
    await expect(page.getByTestId('work-detail')).toContainText(DEMO.title, { timeout: 30_000 })
    await expect(page.getByTestId('work-detail')).toContainText(/no coincide|difiere|distint/i)
    await expect(page.getByTestId('terms-ai-scope')).toContainText(/no/i) // el alcance mostrado es el de los terminos
  })

  test('S3-T-08 la obra alterada muestra el mismatch de terminos y deshabilita la aceptacion (guia 10.5)', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.alteredWorkId))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'failed', { timeout: 30_000 })
    // 4A: el aviso de mismatch vive en el panel de verificación (role=alert) y la aceptación/compra no existen para la obra 1.
    await expect(page.getByTestId('terms-verification').getByRole('alert')).toContainText('no coinciden')
    await expect(page.getByTestId('terms-accept')).toHaveCount(0)
    await expect(page.getByTestId('buy-button')).toHaveCount(0)
  })

  test('S4A-T-09 [MOCK] obra NO-QA con términos que no coinciden: buy-blocked «no coinciden», aceptación y compra deshabilitadas (conserva el oráculo previo de T-08)', TAGS.mock, async ({ page, rpc }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    // El id 40 no es la obra de QA: la UI sí monta PurchasePanel y debe bloquear por hash distinto (el hash demo no corresponde a este id).
    rpc.stubFns({ get_listing: () => readSimResult(listingScVal(sampleWork({ id: 40n }), sampleTerms({ workId: 40n }))) })
    await page.goto(ROUTES.work(40n))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'failed', { timeout: 30_000 })
    await expect(page.getByTestId('buy-blocked')).toContainText('no coinciden')
    await expect(page.getByTestId('terms-accept')).toBeDisabled()
    await expect(page.getByTestId('buy-button')).toBeDisabled()
  })
})
