import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { xdr } from '@stellar/stellar-sdk'
import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS, WITH_NEG_SERVERS, negUrl } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { listingScVal, readSimResult, sampleTerms, sampleWork, sc } from '../support/rpc-mock'

// Vista previa de la obra 3 (plan S4A-P-01..08; UX-SPEC 4.2/4.5). Regla: red testnet + contractId + workId 3 + content_hash
// on-chain == originalSha256. Los casos con seam son [MOCK]: sirven una obra sintetica con el id/hash elegido.
const here = path.dirname(fileURLToPath(import.meta.url))
const ASSETS = JSON.parse(readFileSync(path.resolve(here, '..', '..', 'app', 'public', 'images', 'artworks', 'demo-assets.json'), 'utf8')) as Record<string, string | number>
const ORIGINAL = String(ASSETS.originalSha256)
const PREVIEW_HASH = String(ASSETS.previewSha256)
const ORIGINAL_NAME = String(ASSETS.originalKitFilename)

const stubWork = (rpc: import('../support/rpc-mock').RpcMock, id: bigint, hash: string) => {
  const w = sampleWork({ id, title: `Obra seam ${id}`, contentHash: hash })
  const t = sampleTerms({ workId: id })
  rpc.stubFns({
    get_listing: () => readSimResult(listingScVal(w, t)),
    work_count: () => readSimResult(sc.u64(id)),
    list_listings: (args) => readSimResult(xdr.ScVal.scvVec(BigInt(args[0] as number) <= id ? [listingScVal(w, t)] : [])),
  })
}
const noArtwork = async (page: import('@playwright/test').Page) => {
  await expect(page.locator('img[src*="/images/artworks/"]')).toHaveCount(0)
  await expect(page.locator('[data-testid="work-image"], [data-testid="listing-image"]')).toHaveCount(0)
}

test.describe('Vista previa de la obra 3 (INC4A)', () => {
  test('S4A-P-01 [REAL] obra 3 en testnet: si el content_hash on-chain coincide, imagen + etiqueta IA; si no, fallback (coherente con la regla)', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(3))
    await expect(page.getByTestId('work-detail')).toBeVisible({ timeout: 30_000 })
    const hashShown = await page.getByText(/^[0-9a-f]{64}$/).first().textContent().catch(() => null)
    // abrir los detalles para leer el content_hash real mostrado
    await page.getByTestId('tech-details').locator('summary', { hasText: 'Huellas' }).click()
    const hashes = await page.getByTestId('tech-details').locator('.mono.wrap').allInnerTexts()
    void hashShown
    expect(hashes.length).toBeGreaterThan(0)
    const matches = hashes[0] === ORIGINAL
    await expect(page.getByTestId('work-image')).toHaveCount(matches ? 1 : 0)
    if (matches) {
      await expect(page.getByTestId('work-image-caption')).toContainText('Imagen generada con IA para demostración')
      await expect(page.getByTestId('work-image')).toHaveAttribute('src', String(ASSETS.preview))
    } else {
      await expect(page.getByTestId('work-image-fallback')).toBeVisible()
    }
  })

  test('S4A-P-01b [MOCK] hash on-chain == originalSha256 en la obra 3: imagen visible con etiqueta y badge IA, tambien en el marketplace (P-08)', TAGS.mock, async ({ page, rpc }) => {
    stubWork(rpc, 3n, ORIGINAL)
    await page.goto(ROUTES.work(3))
    await expect(page.getByTestId('work-image')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('work-image')).toHaveAttribute('src', String(ASSETS.preview))
    await expect(page.getByTestId('work-image-caption')).toContainText('Imagen generada con IA para demostración; no acredita autoría humana.')
    // Inc 4B: el badge «Imagen generada con IA» se quito; el aviso IA queda solo en el pie de la imagen (una vez).
    await expect(page.getByTestId('work-summary').getByText('Imagen generada con IA', { exact: true })).toHaveCount(0)
    await expect(page.getByTestId('work-detail').getByText(/Imagen generada con IA para demostración/)).toHaveCount(1)
    await page.goto(ROUTES.marketplace)
    await expect(page.locator('[data-testid="listing-card"][data-work-id="3"] [data-testid="listing-image"]')).toBeVisible({ timeout: 30_000 })
    const c3 = page.locator('[data-testid="listing-card"][data-work-id="3"]')
    await expect(c3.getByTestId('listing-image-caption')).toHaveText('Imagen generada con IA para demostración; no acredita autoría humana.')
    await expect(c3.getByTestId('listing-badge-kind')).toHaveCount(0) // Inc 4B: sin badge IA en la tarjeta
    await expect(c3.getByText(/Imagen generada con IA para demostración/)).toHaveCount(1)
    expect(await page.locator('[data-testid="work-image"]').count()).toBe(0)
  })

  test('S4A-P-02 [MOCK] content_hash distinto: sin imagen, fallback accesible, en detalle y en marketplace (P-08)', TAGS.mock, async ({ page, rpc }) => {
    stubWork(rpc, 3n, 'f'.repeat(64))
    await page.goto(ROUTES.work(3))
    await expect(page.getByTestId('work-image-fallback')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('work-image-fallback')).toHaveAttribute('role', 'img')
    await expect(page.getByTestId('work-image-fallback')).toHaveAttribute('aria-label', 'Esta obra no tiene imagen de vista previa')
    await noArtwork(page)
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('listing-fallback').first()).toBeVisible({ timeout: 30_000 })
    await noArtwork(page)
  })

  test('S4A-P-03 [MOCK] content_hash == previewSha256 (hash del WebP): nunca habilita la imagen', TAGS.mock, async ({ page, rpc }) => {
    stubWork(rpc, 3n, PREVIEW_HASH)
    await page.goto(ROUTES.work(3))
    await expect(page.getByTestId('work-image-fallback')).toBeVisible({ timeout: 30_000 })
    await noArtwork(page)
  })

  test('S4A-P-05 [MOCK] obras 1 y 2 con el hash correcto: sin vista previa (solo la obra 3)', TAGS.mock, async ({ page, rpc }) => {
    for (const id of [1n, 2n, 4n]) {
      stubWork(rpc, id, ORIGINAL)
      await page.goto(ROUTES.work(id))
      await expect(page.getByTestId('work-image-fallback'), `obra ${id}`).toBeVisible({ timeout: 30_000 })
      await noArtwork(page)
    }
  })

  test('S4A-P-04/06 [MOCK] contrato distinto o red distinta en la config: la app bloquea (fail-closed) y no hay imagen', TAGS.mock, async ({ page }) => {
    test.skip(!WITH_NEG_SERVERS, 'requiere servidores de config invalida (dev-e2e)')
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    for (const n of ['otherContract', 'badPassphrase'] as const) {
      await page.goto(`${negUrl(n)}${ROUTES.work(3)}`)
      await expect(page.getByRole('heading', { level: 1, name: /Configuración no válida/ }), n).toBeVisible({ timeout: 30_000 })
      await noArtwork(page)
    }
  })

  test('S4A-P-07 [REAL] el PNG original no se sirve, enlaza ni aparece en el DOM', TAGS.real, async ({ page, request }) => {
    for (const r of [ROUTES.landing, ROUTES.marketplace, ROUTES.work(3), ROUTES.work(2)]) {
      await page.goto(r)
      await page.waitForLoadState('networkidle')
      const html = await page.content()
      expect(html, r).not.toContain(ORIGINAL_NAME)
      expect(html, r).not.toMatch(/original\.png/)
      expect(await page.locator('a[href$=".png"], img[src$=".png"]').count(), r).toBe(0)
    }
    for (const p of [`/images/artworks/${ORIGINAL_NAME}`, `/${ORIGINAL_NAME}`, `/images/${ORIGINAL_NAME}`]) {
      const res = await request.get(p)
      expect(res.headers()['content-type'] ?? '', p).not.toMatch(/image\/png/)
    }
  })
})
