import { test, expect, TAGS, configErrorHeading } from '../support/fixtures'
import { NEG_SERVERS, negUrl, WITH_NEG_SERVERS, type NegServer, ACCOUNTS, RPC_HOST } from '../support/env'
import { installWalletMock, signCount, touchCount } from '../support/wallet-mock'
import { ROUTES } from '../support/routes'
import { readSimResult, sc } from '../support/rpc-mock'

// Configuracion fail-closed (guia 10.3, Apendice A.1). Cada variante invalida corre en su propio servidor de la app
// (playwright.config.ts). Oraculo comun: pantalla de config bloqueada (role=alert, h1 "Configuracion no valida") SIN
// opcion de continuar, SIN conectar wallet y SIN llamadas a signTransaction/requestAccess.
// La app no expone testid `config-error`: se usa el h1 y el role=alert.

async function expectBlocked(page: import('@playwright/test').Page, name: NegServer) {
  await page.goto(`${negUrl(name)}${ROUTES.marketplace}`)
  await expect(configErrorHeading(page)).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('alert').filter({ hasText: 'Configuración no válida' })).toBeVisible()
  await expect(page.getByTestId('wallet-connect')).toHaveCount(0)
  await expect(page.locator('article.card')).toHaveCount(0)
  expect(await touchCount(page)).toBe(0) // el adaptador no consulto la wallet
  expect(await signCount(page)).toBe(0)
}

test.describe('Config fail-closed', () => {
  test.skip(!WITH_NEG_SERVERS, 'requiere los servidores de config invalida (E2E_TARGET=dev-e2e, E2E_CONFIG_NEG!=0)')
  test.beforeEach(async ({ page }) => { await installWalletMock(page, { address: ACCOUNTS.buyer }) })

  test('S3-CF-01 passphrase de otra red (y Standalone): bloquea', TAGS.mock, async ({ page }) => {
    await expectBlocked(page, 'badPassphrase')
    await expectBlocked(page, 'badPassphraseStandalone')
  })
  test('S3-CF-02 RPC fuera de la allowlist, o http/localhost: bloquea', TAGS.mock, async ({ page }) => {
    await expectBlocked(page, 'badRpcHost')
    await expectBlocked(page, 'badRpcLocalHttp')
  })
  test('S3-CF-03 VITE_CONTRACT_ID vacio: bloquea', TAGS.mock, async ({ page }) => { await expectBlocked(page, 'emptyContract') })
  test('S3-CF-04 VITE_CONTRACT_ID valido (C...) pero distinto del desplegado: bloquea', TAGS.mock, async ({ page }) => { await expectBlocked(page, 'otherContract') })
  test('S3-CF-05 VITE_SAC_ID distinto del desplegado: bloquea', TAGS.mock, async ({ page }) => { await expectBlocked(page, 'otherSac') })

  test('S3-CF-06 payment_token() del contrato != VITE_SAC_ID (RPC simulado): bloquea', TAGS.mock, async ({ page, rpc }) => {
    rpc.stubFns({ payment_token: () => readSimResult(sc.addr('CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV')) })
    await page.goto(ROUTES.marketplace)
    await expect(configErrorHeading(page)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('wallet-connect')).toHaveCount(0)
  })

  test('S3-CF-07a interface_version() != 2 (RPC simulado): bloquea', TAGS.mock, async ({ page, rpc }) => {
    rpc.stubFns({ interface_version: () => readSimResult(sc.u32(3)) })
    await page.goto(ROUTES.marketplace)
    await expect(configErrorHeading(page)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('wallet-connect')).toHaveCount(0)
  })

  test('S3-CF-07b getNetwork con otra passphrase (RPC simulado): bloquea', TAGS.mock, async ({ page, rpc }) => {
    rpc.stub('getNetwork', { friendbotUrl: '', passphrase: 'Standalone Network ; February 2017', protocolVersion: 25 })
    await page.goto(ROUTES.marketplace)
    await expect(configErrorHeading(page)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('wallet-connect')).toHaveCount(0)
  })

  test('S3-CF-08 query/hash ?rpc=&contract=&network= no cambian la config ni los destinos de red (guia 11.1)', TAGS.mock, async ({ page, rpc }) => {
    const hosts = new Set<string>()
    page.on('request', (r) => { try { hosts.add(new URL(r.url()).host) } catch { /* data: */ } })
    await page.goto(`${ROUTES.marketplace}?rpc=https://evil.example&contract=${NEG_SERVERS.otherContract.env.VITE_CONTRACT_ID}&network=mainnet#contract=C`)
    await expect(page.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeVisible({ timeout: 30_000 })
    await expect(configErrorHeading(page)).toHaveCount(0)
    expect(rpc.calls.length).toBeGreaterThan(0)
    expect([...hosts].filter((h) => /evil/.test(h))).toEqual([])
    expect(hosts.has(RPC_HOST)).toBe(true)
  })

  test('S3-CF-09 durante la validacion no se monta la app ni se toca la wallet', TAGS.mock, async ({ page, rpc }) => {
    rpc.stub('getNetwork', async () => { await new Promise((r) => setTimeout(r, 2500)); return 'passthrough' as const })
    await page.goto(ROUTES.marketplace)
    await expect(page.getByRole('status').filter({ hasText: 'Validando configuración' })).toBeVisible()
    await expect(page.getByTestId('wallet-connect')).toHaveCount(0)
    expect(await touchCount(page)).toBe(0)
    await expect(page.getByTestId('wallet-connect')).toBeVisible({ timeout: 30_000 }) // luego monta
  })
})

test.describe('Config valida', () => {
  test('S3-CF-10 con config valida la app arranca contra testnet real (getNetwork + payment_token + interface_version)', TAGS.real, async ({ page, rpc }) => {
    await page.goto(ROUTES.marketplace)
    await expect(page.getByRole('heading', { name: /Configuración no válida/ })).toHaveCount(0)
    await expect.poll(() => rpc.count('getNetwork'), { timeout: 30_000 }).toBeGreaterThan(0)
    await expect.poll(() => rpc.countFn('payment_token'), { timeout: 30_000 }).toBeGreaterThan(0)
    await expect.poll(() => rpc.countFn('interface_version'), { timeout: 30_000 }).toBeGreaterThan(0)
    await expect(page.getByRole('heading', { level: 1, name: 'Marketplace' })).toBeVisible()
  })
})
