import { expect, type Page } from '@playwright/test'
import { ROUTES } from './routes'
import { DEMO } from './env'
import { installRpcSeam } from './rpc-mock'

/** Abre la obra demo con el seam RPC (mock de balance/sim/send/getTransaction) ya instalado. */
export async function openWork(page: Page, seam: Record<string, unknown> = {}, workId: bigint = DEMO.workId): Promise<void> {
  await installRpcSeam(page, seam)
  await page.goto(ROUTES.work(workId))
}

/** Conecta la wallet mock, espera la verificacion de terminos y marca la aceptacion explicita. */
export async function connectAndAccept(page: Page): Promise<void> {
  await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
  await page.getByTestId('wallet-connect').click()
  await expect(page.getByTestId('wallet-address')).toBeVisible()
  await page.getByTestId('terms-accept').check()
}

/** Flujo completo hasta pulsar Comprar. */
export async function buy(page: Page): Promise<void> {
  await connectAndAccept(page)
  await expect(page.getByTestId('buy-button')).toBeEnabled()
  await page.getByTestId('buy-button').click()
}
