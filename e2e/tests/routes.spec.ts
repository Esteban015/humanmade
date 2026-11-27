import { test, expect, TAGS, notFoundHeading } from '../support/fixtures'
import { ROUTES } from '../support/routes'

// Rutas con ids invalidos (guia 11). parseU64Id acepta /^[1-9][0-9]{0,19}$/ y <= 2^64-1.
// Oraculo: pantalla "No encontrado" (h1; la app no expone testid) y CERO lecturas de obra/licencia.
// El ConfigGate hace sus propias simulaciones (payment_token, interface_version): se excluyen del conteo.

const INVALID_IDS = ['abc', '0', '007', '-1', '+1', '1.5', '1e3', '0x10', '18446744073709551616', '%20', '1%20', '99999999999999999999999']

test.describe('Rutas', () => {
  for (const [rid, label, mk] of [
    ['RT-01', 'obra', ROUTES.work],
    ['RT-02', 'licencia', ROUTES.license],
  ] as const) {
    test(`S3-${rid} /${label}/:id con ids invalidos => "No encontrado", sin leer el contrato por la ${label}`, TAGS.mock, async ({ page, rpc }) => {
      const failures: string[] = []
      for (const id of INVALID_IDS) {
        await page.goto(mk(id))
        const ok = await notFoundHeading(page).waitFor({ timeout: 15_000 }).then(() => true, () => false)
        if (!ok) failures.push(id)
      }
      expect(failures, `ids que no dieron "No encontrado" en /${label}/`).toEqual([])
      expect(rpc.countFn('get_listing') + rpc.countFn('get_license') + rpc.countFn('find_license')).toBe(0)
    })
  }

  test('S3-RT-03 id u64 valido maximo y inexistente: "Obra no encontrada" (#1), sin romper', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work('18446744073709551615'))
    await expect(page.getByRole('heading', { name: 'Obra no encontrada' })).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('alert')).toContainText('No se encontró la obra')
  })

  test('S3-RT-04 ruta desconocida => "No encontrado"', TAGS.mock, async ({ page }) => {
    await page.goto('/no-existe/xyz')
    await expect(notFoundHeading(page)).toBeVisible()
  })

  test('S3-RT-05 payload HTML/script en el id de la ruta no se refleja ni se ejecuta', TAGS.mock, async ({ page }) => {
    const dialogs: string[] = []
    page.on('dialog', (d) => { dialogs.push(d.message()); void d.dismiss() })
    await page.goto('/obra/%3Cimg%20src=x%20onerror=alert(1)%3E')
    await expect(notFoundHeading(page)).toBeVisible()
    expect(dialogs).toEqual([])
    expect(await page.locator('img[src="x"]').count()).toBe(0)
  })

  test('S3-RT-06 rutas reales conocidas resuelven (no 404 de la SPA)', TAGS.real, async ({ page }) => {
    for (const r of [ROUTES.publish, ROUTES.creatorPanel, ROUTES.buyerPanel, ROUTES.license(1)]) {
      await page.goto(r)
      await expect(page.getByRole('heading', { level: 1 }).first(), r).toBeVisible()
      await expect(notFoundHeading(page), r).toHaveCount(0)
    }
  })
})
