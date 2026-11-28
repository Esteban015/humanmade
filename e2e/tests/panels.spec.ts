import { test, expect, TAGS, expectNoSeriousA11y } from '../support/fixtures'
import { ACCOUNTS, EXPLORER } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock, signCount } from '../support/wallet-mock'
import { Keypair } from '@stellar/stellar-sdk'
import { installRpcSeam } from '../support/rpc-mock'
import { openVerify } from '../support/flow'

// Recibo y paneles (US-10, US-11, US-12). Son [REAL-AUTO]: lecturas reales de testnet. Donde se necesita una cuenta,
// la wallet mock solo aporta la DIRECCION; nunca se firma (signTransaction = 0). Los casos con el seam `licenseHash`
// son [MOCK] (la UI rotula "MOCK"). Estado on-chain de referencia (INC2): licencia 1 = comprador GCCSOC...R33E sobre la obra 1.
// Los conteos exactos de obras/licencias dependen del estado de testnet; los oraculos usan relaciones (suma, coincidencia).

async function connect(page: import('@playwright/test').Page, address: string) {
  await installWalletMock(page, { address })
}

test.describe('Recibo y paneles', () => {
  test('S3-RC-01 /licencia/1 muestra la licencia real: obra, comprador, version y precio', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.license(1))
    const d = page.getByTestId('license-detail')
    await expect(d).toBeVisible({ timeout: 30_000 })
    await expect(d).toContainText(ACCOUNTS.buyer.slice(0, 4))
    await expect(page.getByTestId('license-version')).toContainText(/v\d|versi/i)
    await expect(page.getByTestId('license-price')).toContainText(/XLM/)
    await expect(page.getByTestId('license-ledger')).toHaveText(/^\d+$/)
    await expect(page.getByTestId('license-notice')).toContainText(/No es una certificaci.n legal de autor/i)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  })

  test('S3-RC-02 /licencia/999999: "Licencia no encontrada", sin pantalla rota', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.license(999999))
    await expect(page.getByTestId('license-not-found')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('license-not-found')).toContainText(/Licencia no encontrada/i)
    await expect(page.getByTestId('license-detail')).toHaveCount(0)
    await expect(page.getByTestId('license-notice')).toBeVisible()
  })

  test('S3-RC-03 hash de tx de la licencia: nunca se muestra uno no verificado (I3-SEC-03, REAL)', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.license(1))
    const h = page.getByTestId('license-hash')
    await expect(h).toBeVisible({ timeout: 30_000 })
    await expect(h).toHaveAttribute('data-state', /^(verified|out-of-retention|not-found|error)$/, { timeout: 30_000 })
    const state = await h.getAttribute('data-state')
    if (state === 'verified') {
      await expect(h.getByRole('link')).toHaveAttribute('href', new RegExp(`^${EXPLORER}/tx/[0-9a-f]{64}$`))
    } else {
      await expect(h.getByRole('link')).toHaveCount(0) // sin verificar no hay hash ni enlace
    }
  })

  test('S3-RC-04 seam licenseHash "found": enlace a la tx rotulado MOCK; "out_of_retention"/"error": sin enlace', TAGS.mock, async ({ page }) => {
    await installRpcSeam(page, { licenseHash: { status: 'found', hash: 'c'.repeat(64) } })
    await page.goto(ROUTES.license(1))
    const h = page.getByTestId('license-hash')
    await expect(h).toHaveAttribute('data-state', 'verified', { timeout: 30_000 })
    await expect(h.getByRole('link')).toHaveAttribute('href', `${EXPLORER}/tx/${'c'.repeat(64)}`)
    await expect(h).toContainText(/MOCK/)
    for (const [status, state] of [['out_of_retention', 'out-of-retention'], ['error', 'error']] as const) {
      await installRpcSeam(page, { licenseHash: { status } })
      await page.goto(ROUTES.license(1))
      await expect(page.getByTestId('license-hash')).toHaveAttribute('data-state', state, { timeout: 30_000 })
      await expect(page.getByTestId('license-hash').getByRole('link')).toHaveCount(0)
    }
  })

  test('S3-RC-05 verify-form: ID valido navega a /licencia/:id; invalidos se rechazan sin navegar', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.license(999999))
    await expect(page.getByTestId('license-not-found')).toBeVisible({ timeout: 30_000 })
    await openVerify(page) // 4A: acceso compacto (verify-toggle >= 960 px; menu-toggle < 960 px); mismas aserciones
    await expect(page.getByTestId('verify-form')).toBeVisible()
    for (const bad of ['abc', '0', '-1', '1.5', '']) {
      await page.getByTestId('verify-input').fill(bad)
      await page.getByTestId('verify-submit').click()
      await expect(page.getByTestId('verify-error'), `"${bad}"`).toBeVisible()
      expect(new URL(page.url()).pathname).toBe('/licencia/999999')
    }
    await page.getByTestId('verify-input').fill('1')
    await page.getByTestId('verify-submit').click()
    await expect(page).toHaveURL(/\/licencia\/1$/)
    await expect(page.getByTestId('license-detail')).toBeVisible({ timeout: 30_000 })
  })

  test('S3-PN-00 sin wallet: los paneles piden conectar y no leen datos de nadie', TAGS.real, async ({ page }) => {
    for (const r of [ROUTES.buyerPanel, ROUTES.creatorPanel]) {
      await page.goto(r)
      await expect(page.getByTestId('panel-needs-wallet'), r).toBeVisible()
      await expect(page.getByTestId('license-row')).toHaveCount(0)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    }
  })

  test('S3-PN-01 Mis licencias del comprador GCCSOC: lista la licencia 1 (US-11)', TAGS.real, async ({ page }) => {
    await connect(page, ACCOUNTS.buyer)
    await page.goto(ROUTES.buyerPanel)
    await page.getByTestId('wallet-connect').click()
    const rows = page.getByTestId('license-row')
    await expect(rows.first()).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('[data-testid="license-row"][data-license-id="1"]')).toHaveCount(1)
    await expect(page.getByTestId('license-count')).toContainText(/\d+ licencia/)
    await expect(page.getByTestId('license-price').first()).toContainText(/XLM/)
    expect(await signCount(page)).toBe(0)
  })

  test('S3-PN-02 panel del creador: obras del creador; ingresos = suma de price_paid de sus licencias', TAGS.real, async ({ page }) => {
    await connect(page, ACCOUNTS.creator)
    await page.goto(ROUTES.creatorPanel)
    await page.getByTestId('wallet-connect').click()
    const rows = page.getByTestId('creator-work-row')
    await expect(rows.first()).toBeVisible({ timeout: 30_000 })
    expect(await rows.count()).toBeGreaterThanOrEqual(2) // INC2: obras 1 y 2 (puede haber mas si se registraron otras)
    await expect(page.locator('[data-testid="creator-work-row"][data-work-id="1"]')).toHaveCount(1)
    await expect(page.locator('[data-testid="creator-work-row"][data-work-id="2"]')).toHaveCount(1)
    const total = BigInt((await page.getByTestId('creator-revenue').getAttribute('data-stroops')) ?? 'x')
    const perWork = await page.getByTestId('creator-work-revenue').evaluateAll((els) => els.map((e) => e.getAttribute('data-stroops')))
    expect(perWork.reduce((a, s) => a + BigInt(s ?? '0'), 0n)).toBe(total) // ingresos = suma por obra
    const sold = Number(await page.getByTestId('creator-license-total').innerText())
    const perWorkCount = await page.getByTestId('creator-work-license-count').allInnerTexts()
    expect(perWorkCount.reduce((a, s) => a + Number(s), 0)).toBe(sold)
    // Cada licencia listada suma su precio: el total por obra con licencias es > 0 en stroops.
    if (sold > 0) expect(total > 0n).toBe(true)
    await expect(page.getByTestId('creator-revenue-note')).toBeVisible()
    expect(await signCount(page)).toBe(0)
  })

  test('S3-PN-03 cuenta sin datos (direccion publica aleatoria, sin obras ni licencias): estados vacios, sin error', TAGS.real, async ({ page }) => {
    // Direccion nueva por corrida: ACCOUNTS.outsider ya compro la licencia 2 (deriva de estado de testnet). Solo se usa la direccion publica.
    await connect(page, Keypair.random().publicKey())
    await page.goto(ROUTES.buyerPanel)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('panel-empty')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('license-row')).toHaveCount(0)
    await expect(page.getByTestId('panel-error')).toHaveCount(0)
    await page.goto(ROUTES.creatorPanel)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('panel-empty')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('creator-revenue')).toHaveAttribute('data-stroops', '0')
    await expect(page.getByTestId('creator-work-row')).toHaveCount(0)
  })

  test('S3-PN-04 recargar mantiene la vista y coincide con on-chain (TC-68)', TAGS.real, async ({ page }) => {
    await connect(page, ACCOUNTS.buyer)
    await page.goto(ROUTES.buyerPanel)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('license-row').first()).toBeVisible({ timeout: 30_000 })
    const ids = () => page.getByTestId('license-row').evaluateAll((els) => els.map((e) => e.getAttribute('data-license-id')))
    const before = await ids()
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('license-row').first()).toBeVisible({ timeout: 30_000 })
    expect(await ids()).toEqual(before)
  })

  test('S3-PN-06 axe sin critical/serious en panel comprador, panel creador y licencia', TAGS.real, async ({ page }) => {
    await connect(page, ACCOUNTS.creator)
    await page.goto(ROUTES.creatorPanel)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('creator-work-row').first()).toBeVisible({ timeout: 30_000 })
    await expectNoSeriousA11y(page, 'panel creador')
    await page.goto(ROUTES.buyerPanel)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('panel-empty').or(page.getByTestId('license-row').first())).toBeVisible({ timeout: 30_000 })
    await expectNoSeriousA11y(page, 'panel comprador')
    await page.goto(ROUTES.license(1))
    await expect(page.getByTestId('license-detail')).toBeVisible({ timeout: 30_000 })
    await expectNoSeriousA11y(page, 'licencia')
  })
})
