import { test } from '@playwright/test'
import { xdr } from '@stellar/stellar-sdk'
import { ACCOUNTS } from '../support/env'
import { RpcMock, installRpcSeam, listingScVal, readSimResult, sampleTerms, sampleWork, sc } from '../support/rpc-mock'
import { installWalletMock } from '../support/wallet-mock'

const OUT = '../docs/qa/evidence/inc4a'
const VPS = [[1440, 900], [1024, 768], [390, 844]] as const
const ORIGINAL = 'e7010ed606297318d5121322463fbb4ce31a0c9703891d6eae32f786142b41fa'

for (const [w, h] of VPS) {
  test.describe(`capturas ${w}`, () => {
    test.use({ viewport: { width: w, height: h } })
    const shot = async (page: import('@playwright/test').Page, name: string) => { await page.waitForTimeout(800); await page.screenshot({ path: `${OUT}/${name}-${w}.png`, fullPage: true }) }

    test('publicas [REAL]', async ({ page }) => {
      const rpc = new RpcMock(); await rpc.install(page)
      await page.goto('/'); await page.getByTestId('landing-featured').getByTestId('listing-card').first().waitFor({ timeout: 40_000 }); await page.waitForLoadState('networkidle'); await shot(page, 'landing')
      await page.goto('/marketplace'); await page.getByTestId('listing-card').first().waitFor({ timeout: 40_000 }); await page.waitForLoadState('networkidle'); await shot(page, 'marketplace')
      await page.goto('/obra/2'); await page.getByTestId('terms-verification').waitFor(); await page.waitForLoadState('networkidle'); await shot(page, 'detalle-obra2')
      await page.goto('/obra/1'); await page.getByTestId('terms-verification').waitFor(); await page.waitForLoadState('networkidle'); await shot(page, 'detalle-obra1')
      await page.goto('/publicar'); await shot(page, 'publicar-sin-wallet')
    })

    test('obra 3 con vista previa [MOCK]', async ({ page }) => {
      const rpc = new RpcMock(); await rpc.install(page)
      const wk = sampleWork({ id: 3n, title: 'Colores de la quebrada', description: 'Imagen de demostración generada con IA.', contentHash: ORIGINAL })
      const tm = sampleTerms({ workId: 3n })
      rpc.stubFns({
        get_listing: () => readSimResult(listingScVal(wk, tm)),
        work_count: () => readSimResult(sc.u64(3)),
        list_listings: (a) => readSimResult(xdr.ScVal.scvVec(BigInt(a[0] as number) <= 3n ? [listingScVal(wk, tm)] : [])),
      })
      await page.goto('/obra/3'); await page.getByTestId('work-image').waitFor({ timeout: 40_000 }); await shot(page, 'detalle-obra3-MOCK')
      await page.goto('/marketplace'); await page.getByTestId('listing-image').waitFor({ timeout: 40_000 }); await shot(page, 'marketplace-obra3-MOCK')
    })

    test('paneles [REAL] y publicar con vista previa', async ({ page }) => {
      await installWalletMock(page, { address: ACCOUNTS.creator })
      const rpc = new RpcMock(); await rpc.install(page)
      await page.goto('/panel/creador'); await page.getByTestId('wallet-connect').click(); await page.getByTestId('creator-work-row').first().waitFor({ timeout: 40_000 }); await shot(page, 'mis-obras')
      await page.goto('/publicar'); await page.getByTestId('wallet-connect').click(); await page.getByTestId('register-form').waitFor({ timeout: 40_000 })
      await page.getByTestId('register-file').setInputFiles({ name: 'qa.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') })
      await page.getByTestId('register-title').fill('Título con ñ y emoji \u{1F3A8}'); await shot(page, 'publicar-paso1')
    })
    test('mis licencias y recibo', async ({ page }) => {
      await installWalletMock(page, { address: ACCOUNTS.buyer })
      const rpc = new RpcMock(); await rpc.install(page)
      await page.goto('/panel/comprador'); await page.getByTestId('wallet-connect').click(); await page.getByTestId('license-row').first().waitFor({ timeout: 40_000 }); await shot(page, 'mis-licencias')
      await page.goto('/licencia/1'); await page.getByTestId('license-detail').waitFor({ timeout: 40_000 }); await shot(page, 'licencia-1')
    })
    test('recibo [MOCK]', async ({ page }) => {
      await installWalletMock(page, { address: ACCOUNTS.buyer })
      const rpc = new RpcMock(); await rpc.install(page)
      await installRpcSeam(page, { hash: 'd1'.repeat(32), licenseId: '3', getTransaction: ['SUCCESS'] })
      await page.goto('/obra/2'); await page.getByTestId('terms-verification').waitFor(); await page.getByTestId('wallet-connect').click()
      await page.getByTestId('terms-accept').check(); await shot(page, 'compra-resumen-MOCK')
      await page.getByTestId('buy-button').click(); await page.getByTestId('receipt').waitFor({ timeout: 40_000 }); await shot(page, 'recibo-MOCK')
    })
  })
}
