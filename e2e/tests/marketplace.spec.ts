import { test, expect, TAGS, listingCard } from '../support/fixtures'
import { DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { rpcError, listingScVal, sampleWork, sampleTerms, sc } from '../support/rpc-mock'
import { xdr } from '@stellar/stellar-sdk'

// M-01/M-02 leen testnet REAL (list_listings). Estado on-chain de referencia (INC2): 2 obras;
// la obra 2 es la demo (v1, 10 XLM, sin compras); la obra 1 es evidencia de QA (alterada).
// La app no expone testids de marketplace (solo article.card + headings): se usan roles.

const sim = (v: xdr.ScVal) => ({ latestLedger: 5_952_000, results: [{ auth: [], xdr: v.toXDR('base64') }], minResourceFee: '0', events: [] })

test.describe('Marketplace', () => {
  test('S3-M-01 lista real: la obra demo 2 aparece con 10 XLM y v1', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.marketplace)
    await expect(page.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeVisible()
    const card = listingCard(page, DEMO.title)
    await expect(card).toBeVisible({ timeout: 30_000 })
    await expect(card).toContainText(`${DEMO.priceXlm} XLM`)
    await expect(card).toContainText(/Versión\s*1(?!\d)/) // 4A: la tarjeta dice «Versión 1» (antes «Versión de términos v1»); mismo oráculo: v1
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('S3-M-02 la tarjeta navega a /obra/2 y el detalle coincide', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.marketplace)
    const card = listingCard(page, DEMO.title)
    await card.getByTestId('listing-cta').click() // 4A: CTA «Ver y licenciar» (antes «Ver detalle»); mismo oráculo: navega a /obra/2
    await expect(page).toHaveURL(new RegExp(`${ROUTES.work(DEMO.workId)}$`))
    await expect(page.getByTestId('work-detail')).toContainText(DEMO.title, { timeout: 30_000 })
  })

  test('S3-M-03 error de RPC en la lectura: alerta sin exito falso; reintentar muestra la lista real (TC-67)', TAGS.mock, async ({ page, rpc }) => {
    let fail = true
    rpc.stubFns({
      work_count: () => (fail ? rpcError(-32000, 'boom') : 'passthrough'),
      list_listings: () => (fail ? rpcError(-32000, 'boom') : 'passthrough'),
    })
    await page.goto(ROUTES.marketplace)
    await expect(page.getByRole('alert').filter({ hasText: 'No se pudo leer el marketplace' })).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('article.card')).toHaveCount(0)
    fail = false
    await page.getByRole('button', { name: 'Reintentar' }).click()
    await expect(listingCard(page, DEMO.title)).toBeVisible({ timeout: 30_000 })
  })

  test('S3-M-04 paginacion con huecos: paginas vacias no cortan la lista y aparece la obra 25', TAGS.mock, async ({ page, rpc }) => {
    const w = sampleWork({ id: 25n, title: 'Obra veinticinco' })
    const t = sampleTerms({ workId: 25n })
    const starts: bigint[] = []
    rpc.stubFns({
      work_count: () => sim(sc.u64(25)),
      list_listings: (args) => {
        const start = BigInt(args[0] as bigint | number)
        const limit = BigInt(args[1] as bigint | number)
        starts.push(start)
        const has = 25n >= start && 25n < start + limit
        return sim(xdr.ScVal.scvVec(has ? [listingScVal(w, t)] : []))
      },
    })
    await page.goto(ROUTES.marketplace)
    await expect(listingCard(page, 'Obra veinticinco')).toBeVisible({ timeout: 30_000 })
    expect(starts.length).toBeGreaterThan(0)
  })

  test('S3-M-05 formato de precios en bigint: 0,0000001 XLM y un i128 enorme sin e+ ni NaN', TAGS.mock, async ({ page, rpc }) => {
    const items = [
      [sampleWork({ id: 11n, title: 'Precio minimo' }), sampleTerms({ workId: 11n, price: 1n })],
      [sampleWork({ id: 12n, title: 'Precio enorme' }), sampleTerms({ workId: 12n, price: 2n ** 100n })],
    ] as const
    rpc.stubFns({
      work_count: () => sim(sc.u64(12)),
      list_listings: (args) => sim(xdr.ScVal.scvVec(BigInt(args[0] as number) <= 11n ? items.map(([w, t]) => listingScVal(w, t)) : [])),
    })
    await page.goto(ROUTES.marketplace)
    await expect(listingCard(page, 'Precio minimo')).toContainText('0,0000001 XLM', { timeout: 30_000 })
    const big = listingCard(page, 'Precio enorme')
    await expect(big).toContainText((2n ** 100n / 10_000_000n).toString()) // parte entera exacta, sin perdida de precision
    await expect(big).not.toContainText(/e\+|NaN|Infinity/)
  })
})
