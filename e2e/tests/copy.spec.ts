import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS, DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { installRpcSeam } from '../support/rpc-mock'
import { buy, connectAndAccept, openWork } from '../support/flow'

// INC4A copy y etiquetas (plan S4A-T-*, UX-SPEC 3.9b, 3.10, 7, 11). Corre en los 7 viewports.
// Oraculo de «copy prohibido»: el texto VISIBLE (innerText) mas alt/aria-label/title de cada ruta. Las afirmaciones
// (certificad*, garantiz*, protegid*, audit*, almacen*/guard*/sub*) solo se aceptan en oraciones con negacion
// («no verificada ni certificada», «no almacena», «No se sube ni se guarda»): una frase afirmativa es FAIL.

type P = import('@playwright/test').Page

const NEGATION = /\b(no|ni|sin|nunca|ning[uú]n|ninguna)\b/i
const CLAIMS: [string, RegExp][] = [
  ['certificad*', /certificad[oa]s?\b/i],
  ['garantiza*', /garantiz/i],
  ['autoria humana verificada/certificada', /autor[ií]a humana/i],
  ['propiedad intelectual protegida', /propiedad intelectual|protegid[oa]/i],
  ['audit*', /\baudit(ad[oa]s?|or[ií]a)\b/i],
  ['almacenamiento/subida del archivo', /\b(almacen(a|amos|ar)|guard(a|amos|ar)|sub(e|imos|ir))\s+(\w+\s+){0,2}(archivo|obra|original|contenido)/i],
]
// Siempre prohibido (sin excepcion por negacion).
const ABSOLUTE: [string, RegExp][] = [
  ['mainnet', /main\s?net|red principal|pubnet/i],
  ['100%', /100\s?%/],
  ['miles de / millones', /\b(miles|millones) de\b/i],
]

async function visibleCopy(page: P): Promise<string> {
  const text = await page.evaluate(() => {
    const attrs = [...document.querySelectorAll('[alt],[aria-label],[title]')].flatMap((e) => ['alt', 'aria-label', 'title'].map((a) => e.getAttribute(a) ?? '')).filter(Boolean)
    return `${document.body.innerText}\n${attrs.join('\n')}`
  })
  return text
}

function affirmativeClaims(text: string): string[] {
  const sentences = text.split(/(?<=[.!?\n])\s+|\n+/).map((s) => s.trim()).filter(Boolean)
  const out: string[] = []
  for (const s of sentences) for (const [label, re] of CLAIMS) if (re.test(s) && !NEGATION.test(s)) out.push(`[${label}] ${s}`)
  return out
}

const ROUTES_COPY: [string, string][] = [
  ['landing', ROUTES.landing],
  ['marketplace', ROUTES.marketplace],
  ['detalle obra 2', ROUTES.work(DEMO.workId)],
  ['detalle obra 1', ROUTES.work(1)],
  ['licencia 1', ROUTES.license(1)],
  ['publicar', ROUTES.publish],
  ['mis obras', ROUTES.creatorPanel],
  ['mis licencias', ROUTES.buyerPanel],
]

test.describe('Copy y etiquetas (INC4A)', () => {
  for (const [name, route] of ROUTES_COPY) {
    test(`S4A-T-02 ${name}: sin copy prohibido (afirmaciones sin negacion, mainnet, 100%, metricas) ni "Freighter" como nombre de wallet`, TAGS.real, async ({ page }) => {
      await installWalletMock(page, { address: ACCOUNTS.buyer })
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const connect = page.getByTestId('wallet-connect')
      if (await connect.count()) await connect.click()
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 30_000 })
      if (name === 'landing') await expect(page.getByTestId('landing-featured').getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
      if (name === 'marketplace') await expect(page.getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
      const text = await visibleCopy(page)
      expect(affirmativeClaims(text), 'afirmaciones sin negacion').toEqual([])
      for (const [label, re] of ABSOLUTE) expect(text.match(re)?.[0] ?? null, `copy prohibido: ${label}`).toBeNull()
      if (name === 'landing') {
        expect(text.match(/\b\d[\d.,]*\+?\s*(creadores|usuarios|artistas|obras|licencias|transacciones|compradores)\b/i)?.[0] ?? null, 'metrica inventada en la landing').toBeNull()
        expect(text).not.toMatch(/testimonio|"[^"]{20,}"\s*[-—]\s*[A-Z]/)
      }
      // «Varial» como nombre de la wallet: «Freighter» solo como «anteriormente Freighter» dentro del aviso de instalacion.
      const withoutHint = text.replace(/\(?anteriormente Freighter\)?/gi, '')
      expect(withoutHint.match(/freighter/i)?.[0] ?? null, 'Freighter como nombre de wallet').toBeNull()
    })
  }

  test('S4A-T-03 el boton de conexion dice «Conectar Varial» y el aviso de instalacion nombra Varial', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { installed: false })
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('wallet-connect')).toHaveText('Conectar Varial')
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-install-hint')).toContainText('Varial')
  })

  test('S4A-T-04 resumen de pago: precio, comision estimada y margen preventivo son conceptos distintos; la comision real no se inventa', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { hash: 'a'.repeat(64), licenseId: '3', getTransaction: ['SUCCESS'] })
    await connectAndAccept(page)
    const labels = await page.locator('dl[aria-label="Resumen de pago"] dt').allInnerTexts()
    expect(labels).toEqual(['Precio de la licencia', 'Comisión estimada de red', 'Margen preventivo'])
    await expect(page.getByTestId('pay-price')).toHaveText('10 XLM')
    await expect(page.getByTestId('pay-fee-estimated')).toContainText('Se calcula al simular')
    await expect(page.getByTestId('pay-margin')).toHaveText('2 XLM')
    await expect(page.getByTestId('pay-margin').locator('..')).toContainText('No se cobra')
    await expect(page.getByTestId('pay-required')).toContainText('precio + comisión estimada + margen preventivo')
    await expect(page.getByTestId('pay-required')).toContainText('12 XLM')
    await expect(page.getByTestId('pay-fee-estimated').locator('..')).toContainText('HumanMade no cobra comisión de plataforma')
    await page.getByTestId('buy-button').click()
    await expect(page.getByTestId('receipt')).toBeVisible({ timeout: 30_000 })
    // La comision REAL solo se muestra si el flujo la expone; hoy no la expone y la UI no la fabrica a partir de la estimada.
    await expect(page.getByTestId('receipt-fee-real')).toHaveCount(0)
    await expect(page.getByTestId('receipt')).not.toContainText(/Comisión real/)
  })

  test('S4A-T-04b fondos insuficientes usa el copy de la spec (precio + comision estimada + margen preventivo; "No se firmo nada")', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await openWork(page, { balance: '50000000' })
    await buy(page)
    const err = page.getByTestId('buy-error')
    await expect(err).toContainText('precio + comisión estimada + margen preventivo')
    await expect(err).toContainText('No se firmó nada')
    await expect(err).toContainText('Necesitas al menos 12 XLM')
  })

  test('S4A-T-05 la insignia Testnet es visible con el menu cerrado en todos los viewports y en todas las rutas', TAGS.real, async ({ page }) => {
    await installRpcSeam(page, {})
    for (const r of [ROUTES.landing, ROUTES.marketplace, ROUTES.work(DEMO.workId), ROUTES.publish, ROUTES.license(1)]) {
      await page.goto(r)
      await expect(page.getByTestId('network-badge'), r).toBeVisible()
      await expect(page.getByTestId('network-badge'), r).toContainText('Testnet')
      const compact = (page.viewportSize()?.width ?? 1280) < 960
      await expect(page.getByTestId(compact ? 'menu-toggle' : 'site-nav'), r).toBeVisible()
    }
  })

  test('S4A-T-06 paso 1 de publicar: no dice que el archivo se sube/guarda y aclara que no se registra IA on-chain (UX-08)', TAGS.mock, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.creator })
    await page.goto(ROUTES.publish)
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('register-form')).toBeVisible({ timeout: 30_000 })
    const text = await visibleCopy(page)
    expect(text).toContain('No se sube ni se guarda en ningún lado')
    expect(text).toContain('HumanMade no registra en la cadena si el contenido fue generado o asistido por IA')
    expect(affirmativeClaims(text)).toEqual([])
  })
})
