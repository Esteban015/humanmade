import { test, expect, TAGS, hasHorizontalOverflow } from '../support/fixtures'
import { ROUTES } from '../support/routes'
import { ORIGINAL, stubCatalog } from '../support/catalog'

// Grilla del catalogo sin overflow y con tarjetas de alto coherente por fila (INC4B-QA-01). El viewport lo fija el proyecto
// (360/390/768/1024/1280/1440/1920). Catalogo sintetico de 6 obras (3 con vista previa, 2 demo, 4-6 normales) para forzar varias filas.
test.describe('Catalogo: layout (INC4B)', () => {
  test('S4B-L-01 [MOCK] grilla sin overflow horizontal; tarjetas dentro del viewport; alto igual por fila; sin superposicion; evidencia abierta tambien', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, [{ id: 1n }, { id: 2n }, { id: 3n, hash: ORIGINAL }, { id: 4n }, { id: 5n }, { id: 6n }])
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('available-listings').getByTestId('listing-card')).toHaveCount(5, { timeout: 30_000 })
    await page.getByTestId('technical-records').locator('summary').click()
    await expect(page.getByTestId('technical-records').getByTestId('listing-card')).toBeVisible()
    await page.getByTestId('listing-image').first().evaluate((i) => (i as HTMLImageElement).decode().catch(() => undefined))
    expect(await hasHorizontalOverflow(page)).toBe(false)
    const vw = page.viewportSize()!.width
    for (const sel of ['available-listings', 'technical-records']) {
      const rects = await page.getByTestId(sel).getByTestId('listing-card').evaluateAll((els) =>
        els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, h: r.height } }),
      )
      expect(rects.length).toBeGreaterThan(0)
      const rows = new Map<number, number[]>()
      for (const r of rects) {
        expect(r.l, `${sel} borde izq`).toBeGreaterThanOrEqual(0)
        expect(r.r, `${sel} borde der`).toBeLessThanOrEqual(vw + 1)
        const key = [...rows.keys()].find((k) => Math.abs(k - r.t) < 2) ?? r.t
        rows.set(key, [...(rows.get(key) ?? []), r.h])
      }
      for (const [top, hs] of rows) expect(Math.max(...hs) - Math.min(...hs), `${sel} fila @${top}: alturas ${hs.join(',')}`).toBeLessThanOrEqual(1)
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const x = rects[i], y = rects[j]
        const overlap = x.l < y.r - 1 && y.l < x.r - 1 && x.t < y.t + y.h - 1 && y.t < x.t + x.h - 1
        expect(overlap, `${sel} tarjetas ${i}/${j} superpuestas`).toBe(false)
      }
    }
    const all = await page.getByTestId('available-listings').getByTestId('listing-card').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))
    expect(Math.max(...all) / Math.min(...all), 'sin huecos de alto desproporcionados entre tarjetas').toBeLessThan(2.5)
  })
})
