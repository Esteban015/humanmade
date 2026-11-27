import { test as base, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { RpcMock } from './rpc-mock'

/**
 * Fixtures comunes.
 * - `rpc`: RpcMock ya instalado (lecturas pasan a testnet real, sendTransaction bloqueado).
 *   Tras cada test se exige que no haya habido ningun sendTransaction sin stub.
 * - `consoleErrors`: errores de consola recolectados (el test decide si los permite).
 */
export const test = base.extend<{ rpc: RpcMock; consoleErrors: string[] }>({
  rpc: async ({ page }, use) => {
    const rpc = new RpcMock()
    await rpc.install(page)
    await use(rpc)
    rpc.assertNoRealSends()
  },
  consoleErrors: async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`) })
    await use(errors)
  },
})
export { expect }

export const TAGS = {
  mock: { tag: '@mock' },
  real: { tag: '@real-auto' },
} as const

/** axe con el criterio de QA-14/TC-72: 0 violaciones critical/serious en WCAG 2.0/2.1 A y AA. */
export async function expectNoSeriousA11y(page: Page, label = ''): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const blocking = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(
    blocking.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodos`),
    `axe critical/serious ${label}`,
  ).toEqual([])
}

/** true si el documento desborda horizontalmente el viewport. */
export async function hasHorizontalOverflow(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
}

/** Pantalla "No encontrado" (h1 de NotFoundPage; la app no expone testid propio). */
export const notFoundHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'No encontrado' })
/** Pantalla de config bloqueada (ConfigErrorView; role=alert, h1). */
export const configErrorHeading = (page: Page) => page.getByRole('heading', { level: 1, name: /Configuración no válida/ })
/** Tarjeta de obra del marketplace (article.card con el titulo como h3). */
export const listingCard = (page: Page, title: string | RegExp) => page.locator('article.card').filter({ has: page.getByRole('heading', { level: 3, name: title }) })
