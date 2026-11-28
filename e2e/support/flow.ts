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

// ---------------------------------------------------------------------------------------------------------------
// /publicar (MOCK: puerto de publicacion de prueba; ninguna transaccion existe en la red)
// ---------------------------------------------------------------------------------------------------------------
import { createHash, randomBytes } from 'node:crypto'

/** Archivo ALEATORIO por corrida (QA-15): marcador ASCII unico para poder buscarlo en el trafico de red. */
export function randomFile(): { name: string; mimeType: string; buffer: Buffer; marker: string; sha256: string } {
  const marker = `HMQA-${randomBytes(12).toString('hex')}`
  const buffer = Buffer.from(`${marker}\n${randomBytes(64).toString('hex')}`)
  return { name: `${marker}.txt`, mimeType: 'text/plain', buffer, marker, sha256: createHash('sha256').update(buffer).digest('hex') }
}

/** Abre /publicar con el seam instalado y la wallet mock conectada. */
export async function openPublish(page: Page, publish: Record<string, unknown> = {}, seam: Record<string, unknown> = {}): Promise<void> {
  await installRpcSeam(page, { ...seam, publish })
  await page.goto(ROUTES.publish)
  await page.getByTestId('wallet-connect').click()
  await expect(page.getByTestId('register-form')).toBeVisible({ timeout: 30_000 })
}

/** Paso 1: elige archivo aleatorio, completa el titulo y envia. No espera el resultado. */
export async function fillRegister(page: Page, file = randomFile(), title = 'Obra QA'): Promise<ReturnType<typeof randomFile>> {
  await page.getByTestId('register-file').setInputFiles({ name: file.name, mimeType: file.mimeType, buffer: file.buffer })
  await expect(page.getByTestId('register-hash')).toHaveText(file.sha256)
  await page.getByTestId('register-title').fill(title)
  await page.getByTestId('register-submit').click()
  return file
}

/** Paso 1 completo hasta ver el formulario de consentimiento. */
export async function registerToStep2(page: Page, file = randomFile()): Promise<ReturnType<typeof randomFile>> {
  await fillRegister(page, file)
  await expect(page.getByTestId('consent-form')).toBeVisible({ timeout: 30_000 })
  return file
}

/** Paso 2 completo (derechos + IA=no) hasta ver el formulario de publicacion. */
export async function consentToStep3(page: Page): Promise<void> {
  await page.getByTestId('consent-rights').check()
  await page.getByTestId('consent-ai-no').check()
  await page.getByTestId('consent-submit').click()
  await expect(page.getByTestId('publish-form')).toBeVisible({ timeout: 30_000 })
}

// ---------------------------------------------------------------------------------------------------------------
// INC4A: header (UX-SPEC 2). La verificacion publica ya no es un campo siempre visible.
// ---------------------------------------------------------------------------------------------------------------
/** Banda C (< 960 px): el acceso de verificacion vive dentro del menu colapsable. */
export const isCompactHeader = (page: Page): boolean => (page.viewportSize()?.width ?? 1280) < 960

/** Abre el acceso de verificacion segun la banda: menu-toggle (< 960 px) o verify-toggle (>= 960 px). */
export async function openVerify(page: Page): Promise<void> {
  if (isCompactHeader(page)) {
    const menu = page.getByTestId('menu-toggle')
    if ((await menu.getAttribute('aria-expanded')) !== 'true') await menu.click()
  } else {
    const toggle = page.getByTestId('verify-toggle')
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click()
  }
  await expect(page.getByTestId('verify-input')).toBeVisible()
}
