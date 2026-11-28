import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { xdr } from '@stellar/stellar-sdk'
import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS, DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { listingScVal, readSimResult, sampleTerms, sampleWork, sc } from '../support/rpc-mock'

// Markdown seguro de los terminos y texto on-chain escapado (plan S4A-X-01..05; UX-SPEC 5.2).
const here = path.dirname(fileURLToPath(import.meta.url))
const TEMPLATE_DEMO = readFileSync(path.resolve(here, '..', '..', 'app', 'public', 'terms', 'hm-license-template-demo.md'))

const HOSTILE = '<img src=x onerror="window.__xss=1"> <script>window.__xss=1</script> [x](javascript:window.__xss=1) <iframe src="https://evil.example"></iframe> **ok** &lt;b&gt;'

test.describe('Markdown seguro y escapado (INC4A)', () => {
  test('S4A-X-04 [REAL] terms-text conserva los bytes exactos de la plantilla; terms-rendered solo usa elementos permitidos', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.workId))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await page.getByTestId('terms-exact-details').locator('summary').click()
    const shown = await page.getByTestId('terms-text').evaluate((el) => (el as HTMLElement).textContent ?? '')
    expect(Buffer.from(shown, 'utf8').equals(TEMPLATE_DEMO), 'texto exacto == bytes de la plantilla').toBe(true)
    const tags = await page.getByTestId('terms-rendered').evaluate((el) => [...new Set([...el.querySelectorAll('*')].map((n) => n.tagName.toLowerCase()))])
    for (const t of tags) expect(['h1', 'h2', 'h3', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'code', 'br'], `etiqueta ${t} en terms-rendered`).toContain(t)
    await expect(page.getByTestId('terms-rendered').locator('a, img, script, iframe, table')).toHaveCount(0)
  })

  test('S4A-X-05 [MOCK] plantilla servida alterada: hash no coincide, no se renderiza Markdown hostil, nada se ejecuta, compra bloqueada', TAGS.mock, async ({ page }) => {
    const dialogs: string[] = []
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss() })
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await page.route('**/terms/hm-license-template-demo.md', (r) => r.fulfill({ status: 200, contentType: 'text/markdown', body: `# Hostil\n\n${HOSTILE}\n` }))
    await page.goto(ROUTES.work(DEMO.workId))
    await expect(page.getByTestId('terms-verification')).not.toHaveAttribute('data-state', 'pending', { timeout: 30_000 })
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'failed')
    await expect(page.getByTestId('terms-rendered')).toHaveCount(0)
    await expect(page.locator('main img[src="x"], main script, main iframe, main a[href^="javascript:"]')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss)).toBeUndefined()
    expect(dialogs).toEqual([])
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('buy-button')).toBeDisabled()
  })

  test('S4A-X-02 [MOCK] titulo y descripcion on-chain con HTML/entidades: texto literal en tarjeta, landing y detalle', TAGS.mock, async ({ page, rpc }) => {
    const dialogs: string[] = []
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss() })
    const title = '<b>negrita</b> &lt;i&gt; <img src=x onerror="window.__xss=1">'
    const w = sampleWork({ id: 50n, title, description: HOSTILE })
    const t = sampleTerms({ workId: 50n })
    rpc.stubFns({
      get_listing: () => readSimResult(listingScVal(w, t)),
      work_count: () => readSimResult(sc.u64(50)),
      list_listings: (args) => readSimResult(xdr.ScVal.scvVec(BigInt(args[0] as number) <= 50n ? [listingScVal(w, t)] : [])),
    })
    const clean = async () => {
      expect(await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss)).toBeUndefined()
      expect(dialogs).toEqual([])
      await expect(page.locator('main img[src="x"], main script, main iframe, main b, main a[href^="javascript:"], main a[href*="evil.example"]')).toHaveCount(0)
    }
    for (const r of [ROUTES.marketplace, ROUTES.landing]) {
      await page.goto(r)
      await expect(page.getByTestId('listing-title').first()).toHaveText(title, { timeout: 30_000 })
      await clean()
    }
    await page.goto(ROUTES.work(50n))
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title, { timeout: 30_000 })
    await expect(page.getByText(HOSTILE, { exact: true })).toBeVisible()
    await clean()
  })
})
