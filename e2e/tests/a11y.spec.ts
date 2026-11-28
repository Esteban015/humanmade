import { test, expect, TAGS, expectNoSeriousA11y } from '../support/fixtures'
import { ACCOUNTS, DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { buy, connectAndAccept, openWork, openPublish, registerToStep2, consentToStep3 } from '../support/flow'

// Accesibilidad basica (TC-72, criterio QA-14): 0 violaciones axe critical/serious con tags
// wcag2a/wcag2aa/wcag21a/wcag21aa; flujo operable por teclado; errores anunciados (role=alert/aria-live).
// Corre en los 3 viewports las pantallas publicas (A-01..A-03).

test.describe('Accesibilidad', () => {
  test('S3-A-01 landing: axe sin critical/serious', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    await page.waitForLoadState('networkidle')
    await expectNoSeriousA11y(page, 'landing')
  })
  test('S3-A-02 marketplace: axe sin critical/serious', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.marketplace)
    await expect(page.locator('article.card').first()).toBeVisible({ timeout: 30_000 })
    await expectNoSeriousA11y(page, 'marketplace')
  })
  test('S3-A-03 detalle de la obra 2: axe sin critical/serious', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.work(DEMO.workId))
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await expectNoSeriousA11y(page, 'detalle')
  })
  test('S3-A-04 paneles y publicar (pantalla inicial): axe sin critical/serious', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.creator })
    for (const r of [ROUTES.buyerPanel, ROUTES.creatorPanel, ROUTES.publish]) {
      await page.goto(r)
      await page.waitForLoadState('networkidle')
      await expectNoSeriousA11y(page, r)
    }
  })

  test('S3-A-05 formularios de registro, consentimiento y publicacion: axe y todos los inputs con label', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.creator })
    await openPublish(page)
    const labelled = async (where: string) => {
      const bad = await page.locator('input:not([type=hidden]), textarea, select').evaluateAll((els) =>
        els.filter((e) => {
          const el = e as HTMLInputElement
          return !(el.labels && el.labels.length) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')
        }).map((e) => e.outerHTML.slice(0, 80)),
      )
      expect(bad, `inputs sin label en ${where}`).toEqual([])
    }
    await labelled('paso 1')
    await expectNoSeriousA11y(page, 'publicar paso 1')
    await registerToStep2(page)
    await labelled('paso 2')
    await expectNoSeriousA11y(page, 'publicar paso 2')
    await consentToStep3(page)
    await page.getByTestId('publish-price').fill('5')
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await labelled('paso 3')
    await expectNoSeriousA11y(page, 'publicar paso 3')
    await page.getByTestId('publish-price').fill('abc')
    await expect(page.getByTestId('publish-price-error')).toBeVisible()
    await expectNoSeriousA11y(page, 'publicar paso 3 con error')
  })

  test('S3-A-06 errores de compra y de wallet se anuncian (role=alert / aria-live) y axe sigue limpio con el error visible', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { simulation: 'no_account' })
    await buy(page)
    await expect(page.getByTestId('buy-error')).toHaveAttribute('role', 'alert')
    await expect(page.getByTestId('buy-status')).toHaveAttribute('aria-live', 'polite')
    await expectNoSeriousA11y(page, 'detalle con error de compra')
  })

  test('S3-A-07 flujo de compra completo solo con teclado (Tab/Space/Enter)', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { hash: 'e'.repeat(64), getTransaction: ['SUCCESS'] })
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    const focusOn = async (testId: string) => {
      for (let i = 0; i < 80; i++) {
        if (await page.getByTestId(testId).evaluate((el) => el === document.activeElement)) return true
        await page.keyboard.press('Tab')
      }
      return false
    }
    expect(await focusOn('wallet-connect'), 'wallet-connect alcanzable con Tab').toBe(true)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('wallet-address')).toBeVisible()
    expect(await focusOn('terms-accept'), 'terms-accept alcanzable con Tab').toBe(true)
    await page.keyboard.press('Space')
    await expect(page.getByTestId('terms-accept')).toBeChecked()
    expect(await focusOn('buy-button'), 'buy-button alcanzable con Tab').toBe(true)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
  })

  test('S3-A-08 foco visible en enlaces, botones y checkbox de aceptacion', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page)
    await connectAndAccept(page)
    for (const sel of ['[data-testid="terms-accept"]', '[data-testid="buy-button"]', 'header a', '.skip']) {
      const el = page.locator(sel).first()
      await page.keyboard.press('Shift+Tab') // modalidad de teclado: :focus-visible solo aplica con teclado
      await el.focus()
      const visible = await el.evaluate((node) => {
        const cs = getComputedStyle(node)
        const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0
        const shadow = cs.boxShadow !== 'none'
        return outline || shadow
      })
      expect(visible, `foco visible en ${sel}`).toBe(true)
    }
  })
})
