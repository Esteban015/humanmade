import { test, expect, TAGS } from '../support/fixtures'
import { TARGET } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock, touchCount, signCount } from '../support/wallet-mock'

// El seam de wallet mock NO debe existir en produccion. Corre solo con E2E_TARGET=preview
// (build de produccion, servido por `vite preview`). Con el seam inyectado, la app debe ignorarlo.

test.describe('Seam de test ausente en produccion', () => {
  test.skip(TARGET !== 'preview', 'ejecutar con E2E_TARGET=preview (build de produccion)')

  test('S3-S-01 build de produccion ignora window.__HM_TEST_WALLET__ (usa Freighter real o muestra instalacion)', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { installed: true })
    await page.goto(ROUTES.marketplace)
    await page.getByTestId('wallet-connect').click()
    // Sin extension real: aviso de instalacion; la wallet mock inyectada nunca fue consultada.
    await expect(page.getByTestId('wallet-install-hint')).toBeVisible()
    expect(await touchCount(page)).toBe(0)
    expect(await signCount(page)).toBe(0)
  })

  test('S3-S-02 el bundle de produccion no contiene la cadena __HM_TEST_WALLET__', TAGS.real, async ({ page }) => {
    const bodies: string[] = []
    page.on('response', async (r) => { if (/\.js(\?|$)/.test(r.url())) bodies.push(await r.text().catch(() => '')) })
    await page.goto(ROUTES.landing)
    await page.waitForLoadState('networkidle')
    expect(bodies.length).toBeGreaterThan(0)
    expect(bodies.filter((b) => b.includes('__HM_TEST_WALLET__')).length).toBe(0)
  })
})
