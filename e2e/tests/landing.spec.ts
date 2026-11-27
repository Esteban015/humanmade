import { test, expect, TAGS, hasHorizontalOverflow } from '../support/fixtures'
import { ROUTES } from '../support/routes'

// Pantalla publica de lectura (FE-01). El app corre en modo e2e: el banner e2e es esperado.

test.describe('Landing', () => {
  test('S3-LD-01 la landing carga con titulo, h1 y acceso al marketplace', TAGS.real, async ({ page, rpc }) => {
    const res = await page.goto(ROUTES.landing)
    expect(res?.status()).toBe(200)
    await expect(page).toHaveTitle(/.+/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('link', { name: /marketplace|obras|explorar/i }).first()).toBeVisible()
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
    await page.getByRole('link', { name: /marketplace|explorar/i }).first().click()
    await expect(page).toHaveURL(/\/marketplace$/)
  })
})
