import { createHash } from 'node:crypto'
import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS } from '../support/env'
import { IMG, SVG_PAYLOAD } from '../support/images'
import { openPublish, consentToStep3, registerToStep2 } from '../support/flow'
import { installWalletMock } from '../support/wallet-mock'

// Publicar: vista previa local, SVG, revocacion de object URL, contadores UTF-8, aviso de terminos (plan S4A-U-*). Todo local/[MOCK].
type P = import('@playwright/test').Page

test.describe('Publicar: carga local (INC4A)', () => {
  test.beforeEach(async ({ page }) => { await installWalletMock(page, { address: ACCOUNTS.creator }) })

  for (const k of ['png', 'jpeg', 'webp', 'gif'] as const) {
    test(`S4A-U-01 ${k}: vista previa local (blob:) con nota; el hash se calcula en el navegador`, TAGS.mock, async ({ page }) => {
      await openPublish(page)
      const f = IMG[k]
      await page.getByTestId('register-file').setInputFiles(f)
      await expect(page.getByTestId('register-preview')).toBeVisible()
      await expect(page.getByTestId('register-preview')).toHaveAttribute('src', /^blob:/)
      await expect(page.getByTestId('register-preview-note')).toContainText('no se envía a ningún servidor')
      await expect(page.getByTestId('register-hash')).toHaveText(createHash('sha256').update(f.buffer).digest('hex'))
    })
  }

  test('S4A-U-02 SVG (por MIME): sin vista previa, sin <object>/<embed>/<svg> inline y sin ejecucion', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await page.getByTestId('register-file').setInputFiles({ name: 'x.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG_PAYLOAD) })
    await expect(page.getByTestId('register-no-preview')).toBeVisible()
    await expect(page.getByTestId('register-no-preview')).toContainText('Este tipo de archivo no tiene vista previa')
    await expect(page.getByTestId('register-preview')).toHaveCount(0)
    await expect(page.locator('main object, main embed, main iframe, main svg[onload]')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss)).toBeUndefined()
  })

  test('S4A-U-02b SVG con MIME falso image/png: no se ejecuta nada (<img> no corre scripts); nunca inline/object', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await page.getByTestId('register-file').setInputFiles({ name: 'x.svg', mimeType: 'image/png', buffer: Buffer.from(SVG_PAYLOAD) })
    await expect(page.getByTestId('register-hash')).toBeVisible()
    await expect(page.locator('main object, main embed, main iframe, main svg')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { __xss?: unknown }).__xss)).toBeUndefined()
  })

  test('S4A-U-03 las object URL se revocan al cambiar de archivo, al quitarlo y al desmontar', TAGS.mock, async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __u: { c: string[]; r: string[] } }
      w.__u = { c: [], r: [] }
      const oc = URL.createObjectURL.bind(URL), or = URL.revokeObjectURL.bind(URL)
      URL.createObjectURL = (o: Blob | MediaSource) => { const u = oc(o); w.__u.c.push(u); return u }
      URL.revokeObjectURL = (u: string) => { w.__u.r.push(u); or(u) }
    })
    await openPublish(page)
    const state = () => page.evaluate(() => (window as unknown as { __u: { c: string[]; r: string[] } }).__u)
    const input = page.getByTestId('register-file')
    await input.setInputFiles(IMG.png)
    await expect(page.getByTestId('register-preview')).toBeVisible()
    await input.setInputFiles(IMG.gif)
    await expect.poll(async () => { const s = await state(); return s.c.length - s.r.length }).toBe(1) // la primera ya se revoco
    await input.setInputFiles([])
    await expect.poll(async () => { const s = await state(); return s.c.filter((u) => !s.r.includes(u)).length }).toBe(0)
    await input.setInputFiles(IMG.webp)
    await expect(page.getByTestId('register-preview')).toBeVisible()
    await page.getByRole('link', { name: 'Marketplace' }).first().click() // desmonta la pantalla (navegacion SPA)
    await expect(page).toHaveURL(/\/marketplace$/)
    await expect.poll(async () => { const s = await state(); return s.c.filter((u) => !s.r.includes(u)).length }).toBe(0)
    expect((await state()).c.length).toBeGreaterThanOrEqual(3)
  })

  test('S4A-U-04 contadores en bytes UTF-8 (no length) y aviso de exceso', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await page.getByTestId('register-file').setInputFiles(IMG.png)
    const title = page.getByTestId('register-title'), desc = page.getByTestId('register-description')
    await title.fill('ñ'.repeat(10))
    await expect(page.getByTestId('register-title-count')).toContainText('20/100 bytes')
    await title.fill('\u{1F3A8}'.repeat(3))
    await expect(page.getByTestId('register-title-count')).toContainText('12/100 bytes')
    await desc.fill('€'.repeat(5))
    await expect(page.getByTestId('register-description-count')).toContainText('15/280 bytes')
    await title.fill('ñ'.repeat(51))
    await expect(page.getByTestId('register-title-count')).toContainText('102/100 bytes')
    await expect(page.getByTestId('register-title-count')).toContainText('Te pasaste por 2 bytes')
    await desc.fill('b'.repeat(281))
    await expect(page.getByTestId('register-description-count')).toContainText('Te pasaste por 1 bytes')
  })

  test('S4A-U-05 aviso de terminos: sin precio valido no hay terminos; con precio valido aparecen y verifican (UX-11)', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await registerToStep2(page)
    await consentToStep3(page)
    await expect(page.getByTestId('publish-form')).toContainText('Los términos aparecen cuando ingresas un precio válido.')
    await expect(page.getByTestId('terms-preview')).toHaveCount(0)
    await page.getByTestId('publish-price').fill('abc')
    await expect(page.getByTestId('publish-price-error')).toBeVisible()
    await expect(page.getByTestId('terms-preview')).toHaveCount(0)
    await page.getByTestId('publish-price').fill('5')
    await expect(page.getByTestId('terms-preview')).toBeVisible()
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await expect(page.getByTestId('publish-form')).toContainText('Términos listos para revisar')
  })

  test('S4A-U-07 indicador de 4 pasos: aria-current="step" avanza 1 -> 2 -> 3 y conserva los testids del Inc 3', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    const cur = () => page.getByTestId('publish-steps').locator('li[aria-current="step"]')
    await expect(page.getByTestId('publish-steps').locator('li')).toHaveCount(4)
    await expect(cur()).toContainText('Obra')
    await registerToStep2(page)
    await expect(cur()).toContainText('Derechos')
    await consentToStep3(page)
    await expect(cur()).toContainText('Condiciones')
    await expect(page.getByTestId('publish-steps')).toContainText('Paso 3 de 4')
  })

  test('S4A-U-08 archivo enorme (30 MB) o tipo desconocido: sin vista previa, mensaje claro, sin colgarse', TAGS.mock, async ({ page }) => {
    await openPublish(page)
    await page.getByTestId('register-file').setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(30 * 1024 * 1024, 7) })
    await expect(page.getByTestId('register-no-preview')).toContainText('demasiado grande', { timeout: 30_000 })
    await expect(page.getByTestId('register-preview')).toHaveCount(0)
    await page.getByTestId('register-file').setInputFiles({ name: 'x.bin', mimeType: '', buffer: Buffer.from('abc') })
    await expect(page.getByTestId('register-no-preview')).toContainText('Este tipo de archivo no tiene vista previa')
    await expect(page.getByTestId('register-hash')).toBeVisible()
  })
})
void ({} as P)
