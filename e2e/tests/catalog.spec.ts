import { xdr } from '@stellar/stellar-sdk'
import type { Page } from '@playwright/test'
import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS, DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock, signCount } from '../support/wallet-mock'
import { readSimResult, sc } from '../support/rpc-mock'
import { ORIGINAL, stubCatalog, type CatalogItem } from '../support/catalog'

// Catalogo comercial (INC4B-QA-01): obra 3 primero, obra 2 segunda, evidencia tecnica plegada, aviso IA unico.
const CAPTION = 'Imagen generada con IA para demostración; no acredita autoría humana.'
const FULL: CatalogItem[] = [{ id: 1n }, { id: 2n }, { id: 3n, hash: ORIGINAL }, { id: 4n, price: 15000000n }]
const ids = (page: Page) =>
  page.getByTestId('available-listings').getByTestId('listing-card').evaluateAll((els) => els.map((e) => e.getAttribute('data-work-id')))

test.describe('Catalogo comercial (INC4B)', () => {
  test('S4B-C-01 [MOCK] orden: obra 3 (vista previa valida) primera, obra 2 segunda, resto por id desc; obra 1 fuera de la grilla', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, FULL)
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('available-listings').getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
    expect(await ids(page)).toEqual(['3', '2', '4'])
    await expect(page.getByTestId('available-listings').getByRole('heading', { level: 2, name: 'Obras disponibles para licenciar' })).toBeVisible()
    await expect(page.getByTestId('available-listings').locator('[data-work-id="1"]')).toHaveCount(0)
    await expect(page.locator('#sec-demo, #sec-others')).toHaveCount(0)
    await expect(page.getByTestId('available-listings')).toHaveCount(1)
    await expect(page.locator('[data-testid="listing-card"]')).toHaveCount(4)
  })

  test('S4B-C-02 [MOCK] sin vista previa valida (hash distinto en obra 3): la demo (obra 2) pasa primero; obra 3 sin imagen', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, [{ id: 1n }, { id: 2n }, { id: 3n, hash: 'f'.repeat(64) }, { id: 4n }])
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('available-listings').getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
    expect(await ids(page)).toEqual(['2', '4', '3'])
    await expect(page.locator('img[src*="/images/artworks/"]')).toHaveCount(0)
  })

  test('S4B-C-03 [MOCK] evidencia tecnica: cerrada al inicio, titulo exacto, abre con Enter/Espacio sobre summary, contiene la obra 1', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, FULL)
    await page.goto(ROUTES.marketplace)
    const rec = page.getByTestId('technical-records')
    await expect(rec).toBeVisible({ timeout: 30_000 })
    const details = rec.locator('details')
    const summary = details.locator('summary')
    await expect(summary).toContainText('Evidencia técnica (registros de prueba QA)')
    expect(await details.getAttribute('open')).toBeNull()
    await expect(rec.locator('[data-work-id="1"]')).toBeHidden()
    await summary.focus()
    await page.keyboard.press('Enter')
    await expect(details).toHaveAttribute('open', '')
    await expect(rec.locator('[data-work-id="1"]')).toBeVisible()
    await page.keyboard.press('Enter')
    expect(await details.getAttribute('open')).toBeNull()
    await page.keyboard.press('Space')
    await expect(details).toHaveAttribute('open', '')
    await expect(rec.locator('[data-testid="listing-card"]')).toHaveCount(1)
    await expect(rec.locator('[data-work-id="1"] [data-testid="listing-badge-kind"]')).toHaveText('Prueba técnica')
  })

  test('S4B-C-04 [MOCK] obra 1 desde la evidencia tecnica: el detalle no permite comprar ni firmar', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, FULL)
    await installWalletMock(page, { address: ACCOUNTS.outsider })
    await page.goto(ROUTES.marketplace)
    await page.getByTestId('technical-records').locator('summary').click()
    await page.locator('[data-testid="listing-card"][data-work-id="1"]').getByTestId('listing-cta').click()
    await expect(page).toHaveURL(new RegExp(`${ROUTES.work(1)}$`))
    await expect(page.getByTestId('work-summary')).toContainText('Prueba técnica', { timeout: 30_000 })
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-address')).toBeVisible()
    await expect(page.getByTestId('work-detail')).toContainText('no se puede licenciar')
    for (const id of ['buy-button', 'terms-accept', 'work-cta-acquire', 'pay-price']) await expect(page.getByTestId(id), id).toHaveCount(0)
    expect(await signCount(page)).toBe(0)
  })

  test('S4B-C-05 [MOCK] aviso IA exactamente una vez en la tarjeta de la obra 3 y una vez en su detalle; sin badge IA', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, FULL)
    await page.goto(ROUTES.marketplace)
    const c3 = page.locator('[data-testid="listing-card"][data-work-id="3"]')
    await expect(c3.getByTestId('listing-image')).toBeVisible({ timeout: 30_000 })
    await expect(c3.getByText(/Imagen generada con IA/)).toHaveCount(1)
    await expect(c3.getByTestId('listing-image-caption')).toHaveText(CAPTION)
    await expect(c3.getByTestId('listing-badge-kind')).toHaveCount(0)
    await expect(page.getByText(/Imagen generada con IA/)).toHaveCount(1) // en toda la pagina del marketplace: una sola vez
    await page.goto(ROUTES.work(3))
    await expect(page.getByTestId('work-image')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText(/Imagen generada con IA/)).toHaveCount(1)
    await expect(page.getByTestId('work-image-caption')).toHaveText(CAPTION)
  })

  test('S4B-C-06 [MOCK] tarjetas: enlace al detalle correcto, precio y condiciones intactos', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, FULL)
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('available-listings').getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
    const exp: Record<string, string> = { '3': '10 XLM', '2': '10 XLM', '4': '1,5 XLM' }
    for (const [id, price] of Object.entries(exp)) {
      const c = page.locator(`[data-testid="available-listings"] [data-testid="listing-card"][data-work-id="${id}"]`)
      await expect(c.getByTestId('listing-cta')).toHaveAttribute('href', `/obra/${id}`)
      await expect(c.getByTestId('listing-price')).toHaveText(price)
      await expect(c.getByTestId('listing-badge-status')).toHaveText('Activa')
      await expect(c.getByTestId('listing-badge-ai-consent')).toHaveText('IA no permitida')
      await expect(c).toContainText(/Versión\s*1(?!\d)/)
    }
    await expect(page.locator('[data-work-id="2"] [data-testid="listing-badge-kind"]')).toHaveText('Demostración')
    await expect(page.locator('[data-work-id="3"] [data-testid="listing-cta"]')).toHaveText('Ver y licenciar')
    await page.locator('[data-work-id="3"] [data-testid="listing-cta"]').click()
    await expect(page).toHaveURL(/\/obra\/3$/)
    await expect(page.getByTestId('work-detail')).toContainText('Obra 3', { timeout: 30_000 })
  })

  test('S4B-C-07 [MOCK] solo la obra 1 (QA): sin grilla disponible; evidencia tecnica plegada; sin alerta', TAGS.mock, async ({ page, rpc }) => {
    stubCatalog(rpc, [{ id: 1n }])
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('technical-records')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('available-listings')).toHaveCount(0)
    expect(await page.getByTestId('technical-records').locator('details').getAttribute('open')).toBeNull()
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('S4B-C-08 [MOCK] catalogo vacio: estado vacio, sin grilla ni evidencia tecnica', TAGS.mock, async ({ page, rpc }) => {
    rpc.stubFns({ work_count: () => readSimResult(sc.u64(0)), list_listings: () => readSimResult(xdr.ScVal.scvVec([])) })
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('marketplace')).toBeVisible()
    await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('available-listings')).toHaveCount(0)
    await expect(page.getByTestId('technical-records')).toHaveCount(0)
    await expect(page.getByTestId('listing-card')).toHaveCount(0)
  })

  test('S4B-C-09 [REAL] testnet: obra 2 en la grilla; obra 1 solo en evidencia tecnica; si la obra 3 tiene imagen valida va primera y la 2 segunda', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.marketplace)
    await expect(page.locator(`[data-testid="available-listings"] [data-work-id="${DEMO.workId}"]`)).toBeVisible({ timeout: 30_000 })
    const order = await ids(page)
    expect(order).not.toContain('1')
    const has3 = await page.locator('[data-testid="available-listings"] [data-work-id="3"] [data-testid="listing-image"]').count()
    if (has3) expect(order[0]).toBe('3')
    expect(order[has3 ? 1 : 0]).toBe('2')
    await expect(page.locator('[data-testid="technical-records"] [data-work-id="1"]')).toHaveCount(1)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
})
