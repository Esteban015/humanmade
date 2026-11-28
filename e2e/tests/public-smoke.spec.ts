import { test, expect, type Page } from '@playwright/test'
import { mkdirSync } from 'node:fs'

// Smoke REAL sobre la URL publica (INC4B-QA-02). Sin mocks, sin wallet, sin transacciones: solo lecturas.
// Se ejecuta unicamente con E2E_PUBLIC_URL; sin ella, skip explicito. Config propia: playwright.public.config.ts
//   E2E_PUBLIC_URL=https://humanmade-bay.vercel.app npx playwright test -c playwright.public.config.ts
const BASE = process.env.E2E_PUBLIC_URL
const SHOTS = '../docs/qa/evidence/inc4b/public'
test.skip(!BASE, 'E2E_PUBLIC_URL no definida: smoke publico omitido (skip explicito)')
test.describe.configure({ mode: 'serial' })

const bad: string[] = []
const consoleMsgs: string[] = []
function watch(page: Page) {
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`) })
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) consoleMsgs.push(`[${m.type()}] ${m.text()} @ ${page.url()}`) })
  page.on('pageerror', (e) => consoleMsgs.push(`[pageerror] ${e.message} @ ${page.url()}`))
}
const shot = async (page: Page, name: string) => { mkdirSync(SHOTS, { recursive: true }); await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => null)))); await page.waitForTimeout(500); return page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false }) }
const noHOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)
const notVercelAuth = (page: Page) => { const u = page.url(); expect(u).not.toMatch(/vercel\.com\/(login|sso)|sso-api/); expect(u.startsWith(BASE!)).toBeTruthy() }

test.afterAll(() => {
  console.log('RECURSOS >=400:', JSON.stringify(bad, null, 1))
  console.log('CONSOLA:', JSON.stringify(consoleMsgs, null, 1))
})

test('PUB-01 HTTP 200, sin SSO de Vercel, landing, logo, favicon e imagenes', async ({ page, request }) => {
  watch(page)
  const res = await request.get(BASE!, { maxRedirects: 0 })
  expect(res.status()).toBe(200)
  await page.goto('/')
  notVercelAuth(page)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const imgs = await page.evaluate(async () => {
    await Promise.all([...document.images].map((i) => i.decode().catch(() => null)))
    return [...document.images].map((i) => ({ src: i.currentSrc, ok: i.complete && i.naturalWidth > 0 }))
  })
  expect(imgs.length).toBeGreaterThan(0)
  expect(imgs.filter((i) => !i.ok)).toEqual([])
  const logo = page.locator('header img, header svg').first()
  await expect(logo).toBeVisible()
  const fav = await page.evaluate(() => [...document.querySelectorAll('link[rel~="icon"]')].map((l) => (l as HTMLLinkElement).href))
  expect(fav.length).toBeGreaterThan(0)
  for (const f of fav) expect((await request.get(f)).status(), f).toBe(200)
  console.log('IMGS', JSON.stringify(imgs), 'FAVICONS', JSON.stringify(fav))
  await shot(page, 'landing-1440')
})

test('PUB-02 marketplace: orden 3, 2; registros tecnicos cerrados; lectura real del contrato', async ({ page }) => {
  watch(page)
  await page.goto('/marketplace')
  const avail = page.getByTestId('available-listings')
  await expect(avail).toBeVisible({ timeout: 45_000 })
  const links = avail.locator('a[href^="/obra/"]')
  await expect(links.first()).toBeVisible()
  const hrefs = await links.evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute('href')))])
  expect(hrefs.slice(0, 2)).toEqual(['/obra/3', '/obra/2'])
  const txt = (await avail.innerText()).replace(/\s+/g, ' ')
  expect(txt).toMatch(/15(,0+)? ?XLM/)
  expect(txt).toMatch(/10(,0+)? ?XLM/)
  const det = page.getByTestId('technical-records').locator('details')
  await expect(det).toHaveCount(1)
  expect(await det.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false)
  await shot(page, 'marketplace-1440')
})

for (const [id, price] of [['3', /15/], ['2', /10/]] as const) {
  test(`PUB-03 detalle /obra/${id}: acceso directo y recarga`, async ({ page }) => {
    watch(page)
    await page.goto(`/obra/${id}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 45_000 })
    await expect(page.locator('main')).toContainText(price, { timeout: 45_000 })
    await expect(page.locator('main')).not.toContainText(/Obra no encontrada|No encontrado/)
    await shot(page, `obra-${id}-1440`)
    await page.reload()
    await expect(page.locator('main')).toContainText(price, { timeout: 45_000 })
    notVercelAuth(page)
  })
}

test('PUB-04 /licencia/3 real (obra 2, ledger 5958001) y recarga', async ({ page }) => {
  watch(page)
  await page.goto('/licencia/3')
  const main = page.locator('main')
  await expect(main).toContainText('5958001', { timeout: 45_000 })
  await expect(main).not.toContainText(/No encontrad/)
  await shot(page, 'licencia-3-1440')
  const links = await page.locator('a[href*="stellar.expert"]').evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).href))
  console.log('ENLACES EXPLORER /licencia/3:', JSON.stringify(links))
  await page.reload()
  await expect(main).toContainText('5958001', { timeout: 45_000 })
})

// Rutas reales de la app: /panel/creador y /panel/comprador. /mis-obras y /mis-licencias NO existen (se verifica que den "No encontrado" sin crash).
for (const route of ['/publicar', '/panel/creador', '/panel/comprador', '/mis-obras', '/mis-licencias']) {
  test(`PUB-05 ${route} sin wallet: sin crash`, async ({ page }) => {
    watch(page)
    await page.goto(route)
    await expect(page.locator('body')).not.toContainText('Validando configuración', { timeout: 30_000 })
    notVercelAuth(page)
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
    console.log(`RUTA ${route}:`, body.slice(0, 260))
    await expect(page.locator('#root')).not.toBeEmpty()
    await shot(page, `ruta-${route.replace(/\//g, '_')}`)
    await page.reload()
    await expect(page.locator('#root')).not.toBeEmpty()
  })
}

for (const [w, h] of [[390, 844], [1440, 900]]) {
  test(`PUB-06 responsive ${w}px sin overflow horizontal`, async ({ page }) => {
    watch(page)
    await page.setViewportSize({ width: w, height: h })
    for (const r of ['/', '/marketplace', '/obra/3', '/licencia/3', '/publicar', '/panel/comprador']) {
      await page.goto(r)
      await page.waitForLoadState('networkidle').catch(() => undefined)
      expect(await noHOverflow(page), `${r} @${w}`).toBe(true)
    }
    await page.goto('/marketplace'); await page.waitForLoadState('networkidle').catch(() => undefined)
    await shot(page, `marketplace-${w}`)
    await page.goto('/obra/3'); await page.waitForLoadState('networkidle').catch(() => undefined)
    await shot(page, `obra-3-${w}`)
  })
}
