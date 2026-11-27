import { test, expect, TAGS, listingCard, hasHorizontalOverflow } from '../support/fixtures'
import { ROUTES } from '../support/routes'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { xdr } from '@stellar/stellar-sdk'
import { listingScVal, readSimResult, sampleTerms, sampleWork, sc } from '../support/rpc-mock'

// Texto del creador como texto plano (SEC-05, guia 12). Los [MOCK] sirven obras sinteticas via rpc.stubFns
// (list_listings/get_listing/work_count) con payloads en titulo/descripcion. Es un MOCK de lectura, no evidencia on-chain.
const XSS_PAYLOADS = [
  '<img src=x onerror="window.__xss=1">',
  '<script>window.__xss=1</script>',
  '"><svg onload="window.__xss=1">',
  '[click](javascript:window.__xss=1)',
  '<a href="https://evil.example">gratis</a>',
]

const IDS = XSS_PAYLOADS.map((_, i) => BigInt(30 + i))
const mk = (id: bigint, over: { title?: string; description?: string; termsUri?: string } = {}) => {
  const i = Number(id - 30n)
  return [
    sampleWork({ id, title: over.title ?? XSS_PAYLOADS[i]!, description: over.description ?? XSS_PAYLOADS[(i + 1) % 5]! }),
    sampleTerms({ workId: id, termsUri: over.termsUri ?? '' }),
  ] as const
}

async function assertNoInjection(page: import('@playwright/test').Page, dialogs: string[]) {
  expect(await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss)).toBeUndefined()
  expect(dialogs).toEqual([])
  expect(await page.locator('main img[src="x"], main svg[onload], main script, main a[href*="evil.example"], main a[href^="javascript:"]').count()).toBe(0)
}

test.describe('XSS y texto plano', () => {
  test('S3-X-01 titulo/descripcion con HTML/script en marketplace: texto literal, nada se ejecuta', TAGS.mock, async ({ page, rpc }) => {
    const dialogs: string[] = []
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss() })
    rpc.stubFns({
      work_count: () => readSimResult(sc.u64(34)),
      list_listings: (args) => {
        const start = BigInt(args[0] as number)
        return readSimResult(xdr.ScVal.scvVec(IDS.filter((i) => i >= start).map((i) => listingScVal(...mk(i)))))
      },
    })
    await page.goto(ROUTES.marketplace)
    for (const p of XSS_PAYLOADS) await expect(page.getByRole('heading', { level: 3, name: p, exact: true })).toBeVisible({ timeout: 30_000 })
    await assertNoInjection(page, dialogs)
  })

  test('S3-X-02 descripcion con HTML/Markdown/enlaces en el detalle: texto literal, sin enlaces generados', TAGS.mock, async ({ page, rpc }) => {
    const dialogs: string[] = []
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss() })
    const id = 33n
    const [w, t] = mk(id)
    rpc.stubFns({ get_listing: () => readSimResult(listingScVal(w, t)) })
    await page.goto(ROUTES.work(id))
    await expect(page.getByRole('heading', { level: 1, name: XSS_PAYLOADS[3]!, exact: true })).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText(XSS_PAYLOADS[4]!, { exact: true })).toBeVisible() // descripcion literal
    await assertNoInjection(page, dialogs)
  })

  test('S3-X-03 terms_uri con javascript:/https: no es enlace', TAGS.mock, async ({ page, rpc }) => {
    const dialogs: string[] = []
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss() })
    for (const uri of ['javascript:window.__xss=1', 'https://evil.example/x']) {
      const [w, t] = mk(32n, { title: 'Obra con URI', description: 'desc', termsUri: uri })
      rpc.stubFns({ get_listing: () => readSimResult(listingScVal(w, t)) })
      await page.goto(ROUTES.work(32n))
      await expect(page.getByRole('heading', { level: 1, name: 'Obra con URI' })).toBeVisible({ timeout: 30_000 })
      expect(await page.locator('a[href="' + uri + '"]').count(), uri).toBe(0)
      await assertNoInjection(page, dialogs)
    }
  })

  test('S3-X-04 titulo de 100 caracteres sin espacios / emoji no rompe el layout', TAGS.mock, async ({ page, rpc }) => {
    const long = 'W'.repeat(100)
    const emoji = '\u{1F3A8}'.repeat(20) // 80 bytes
    rpc.stubFns({
      work_count: () => readSimResult(sc.u64(31)),
      list_listings: (args) => readSimResult(xdr.ScVal.scvVec(BigInt(args[0] as number) <= 30n
        ? [listingScVal(sampleWork({ id: 30n, title: long }), sampleTerms({ workId: 30n })), listingScVal(sampleWork({ id: 31n, title: emoji }), sampleTerms({ workId: 31n }))] : [])),
    })
    for (const vp of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
      await page.setViewportSize(vp)
      await page.goto(ROUTES.marketplace)
      await expect(listingCard(page, long)).toBeVisible({ timeout: 30_000 })
      expect(await hasHorizontalOverflow(page), `overflow ${vp.width}`).toBe(false)
    }
  })

  test('S3-X-05 chequeos estaticos de app/ y dist/: sin innerHTML, sin secretos, wallet unica, sin seam en prod', TAGS.real, async () => {
    const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts', 'qa', 'static-checks.mjs')
    let out = ''
    let code = 0
    try { out = execFileSync(process.execPath, [script], { encoding: 'utf8' }) } catch (e: any) { out = String(e.stdout ?? e); code = e.status ?? 1 }
    expect(code, out).toBe(0)
  })
})
