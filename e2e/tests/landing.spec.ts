import { test, expect, TAGS, hasHorizontalOverflow } from '../support/fixtures'
import { ROUTES } from '../support/routes'

// Pantalla publica de lectura (FE-01). El app corre en modo e2e: el banner e2e es esperado.
// 4A: los enlaces ahora se resuelven por testid del CTA del hero (más específico que `.first()` sobre el header).

test.describe('Landing', () => {
  test('S3-LD-01 la landing carga con titulo, h1 y acceso al marketplace', TAGS.real, async ({ page, rpc }) => {
    const res = await page.goto(ROUTES.landing)
    expect(res?.status()).toBe(200)
    await expect(page).toHaveTitle(/.+/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('link', { name: /marketplace|obras|explorar/i }).first()).toBeVisible()
    await expect(page.getByTestId('hero-cta-explore')).toBeVisible()
    expect(await hasHorizontalOverflow(page)).toBe(false)
    expect(rpc.count('sendTransaction')).toBe(0)
  })

  test('S3-LD-02 la landing no produce errores de consola ni exige wallet', TAGS.real, async ({ page, consoleErrors }) => {
    await page.goto(ROUTES.landing)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Configuración no válida/ })).toHaveCount(0)
    await expect(page.getByTestId('e2e-banner')).toBeVisible() // modo e2e rotulado
    expect(consoleErrors, consoleErrors.join('\n')).toEqual([])
  })

  test('S3-LD-03 el enlace al marketplace navega a /marketplace', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    await page.getByTestId('hero-cta-explore').click()
    await expect(page).toHaveURL(/\/marketplace$/)
  })

  test('S4A-LD-04 hero: h1 exacto, subtitulo, dos CTAs correctos, imagen 4:3 con etiqueta IA visible sobre la imagen', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tu creatividad. Tus condiciones. Tu recompensa.')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(page.getByTestId('hero-cta-explore')).toHaveText('Explorar marketplace')
    await expect(page.getByTestId('hero-cta-explore')).toHaveAttribute('href', '/marketplace')
    await expect(page.getByTestId('hero-cta-publish')).toHaveText('Publicar una obra')
    await expect(page.getByTestId('hero-cta-publish')).toHaveAttribute('href', '/publicar')
    const img = page.getByTestId('hero-image')
    await expect(img).toBeVisible()
    await expect(img).toHaveAttribute('alt', 'Paisaje creativo generado con IA para demostración')
    const label = page.getByTestId('hero-ai-label')
    await expect(label).toBeVisible()
    await expect(label).toHaveText('Imagen generada con IA para demostración')
    const [ib, lb] = [(await img.boundingBox())!, (await label.boundingBox())!]
    expect(lb.x, 'etiqueta dentro de la imagen (x)').toBeGreaterThanOrEqual(ib.x - 1)
    expect(lb.x + lb.width).toBeLessThanOrEqual(ib.x + ib.width + 1)
    expect(lb.y, 'etiqueta dentro de la imagen (y)').toBeGreaterThanOrEqual(ib.y - 1)
    expect(lb.y + lb.height).toBeLessThanOrEqual(ib.y + ib.height + 1)
    expect(lb.y, 'etiqueta en la mitad inferior').toBeGreaterThan(ib.y + ib.height / 2)
    expect(ib.width / ib.height, 'imagen 4:3').toBeCloseTo(4 / 3, 1)
    // la etiqueta tiene fondo solido y contraste >= 4.5:1 (medido)
    const c = await label.evaluate((el) => {
      const cs = getComputedStyle(el)
      const p = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number)
      const L = (c: number[]) => { const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!) }
      const fg = p(cs.color), bg = p(cs.backgroundColor)
      const alpha = bg.length === 4 ? bg[3]! : 1
      const l1 = L(fg), l2 = L(bg)
      return { alpha, ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) }
    })
    expect(c.alpha, 'fondo sólido de la etiqueta').toBe(1)
    expect(c.ratio, 'contraste de la etiqueta IA').toBeGreaterThanOrEqual(4.5)
  })

  test('S4A-LD-05 secciones en el orden de la spec; CTAs hero y final; limites honestos; footer con logo oscuro y eslogan en ingles', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    const headings = await page.locator('main h2').allInnerTexts()
    const expected = [
      'Licenciar con claridad, pagar con transparencia',
      'Cómo funciona',
      'Para creadores',
      'Obras en el marketplace',
      'Por qué Stellar',
      'Empieza hoy',
    ]
    let last = -1
    for (const e of expected) {
      const i = headings.findIndex((h) => h.includes(e))
      expect(i, `h2 «${e}» presente`).toBeGreaterThan(-1)
      expect(i, `h2 «${e}» en orden`).toBeGreaterThan(last)
      last = i
    }
    await expect(page.locator('section[aria-labelledby="h-steps"] ol li')).toHaveCount(4) // 4 pasos
    await expect(page.getByTestId('landing-limits')).toContainText('no certifica la autoría')
    const footer = page.getByTestId('site-footer')
    await expect(footer.locator('img[src="/brand/logo-horizontal-dark.svg"]')).toBeVisible()
    await expect(footer.locator('p[lang="en"]')).toHaveText('Human creativity. Fair compensation.')
    await expect(footer.getByRole('link', { name: 'Marketplace' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Publicar una obra' })).toHaveCount(2) // hero + CTA final
  })

  test('S4A-LD-06 obras destacadas: datos reales del contrato, <= 3, sin la obra 1, coherentes con el marketplace', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    const featured = page.getByTestId('landing-featured')
    await expect(featured.getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
    const ids = await featured.getByTestId('listing-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-work-id')))
    expect(ids.length).toBeGreaterThan(0)
    expect(ids.length).toBeLessThanOrEqual(3)
    expect(ids, 'la obra 1 (prueba técnica) no se destaca').not.toContain('1')
    await expect(featured.getByTestId('featured-empty')).toHaveCount(0)
    await expect(featured.getByTestId('featured-error')).toHaveCount(0)
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
    const market = await page.getByTestId('listing-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-work-id')))
    for (const id of ids) expect(market, `la obra destacada ${id} existe en el marketplace`).toContain(id)
  })
})
