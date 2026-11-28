import { test, expect, TAGS, hasHorizontalOverflow } from '../support/fixtures'
import { ACCOUNTS, DEMO } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { installRpcSeam } from '../support/rpc-mock'
import { isCompactHeader, openVerify, openPublish, consentToStep3 } from '../support/flow'
import { IMG } from '../support/images'

// INC4A: layout del header, overflow y teclado (UX-SPEC 2, 9, 11; plan V-01..V-05, S4A-H-*).
// Corre en los 7 viewports (1920, 1440, 1280, 1024, 768, 390, 360). Lecturas reales de testnet; la wallet mock solo aporta la
// direccion y el saldo viene del seam (saldo enorme: peor caso de ancho). Nada se firma.

const WIDE_BALANCE = '9999999999999999' // ~999.999.999 XLM: saldo mas ancho posible para el header

type P = import('@playwright/test').Page

async function connectedWith(page: P, route: string) {
  await installWalletMock(page, { address: ACCOUNTS.buyer })
  await installRpcSeam(page, { balance: WIDE_BALANCE })
  await page.goto(route)
  await page.getByTestId('wallet-connect').click()
  await expect(page.getByTestId('wallet-address')).toBeVisible()
  await expect(page.getByTestId('wallet-balance')).toBeVisible({ timeout: 30_000 })
}

/** Elementos visibles de un contenedor cuyo borde excede el viewport (desborde por hijo). */
async function overflowingChildren(page: P, selector: string) {
  return page.$$eval(`${selector} *`, (els) => {
    const vw = document.documentElement.clientWidth
    return els
      .filter((e) => {
        const r = e.getBoundingClientRect()
        const cs = getComputedStyle(e)
        return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && (r.right > vw + 1 || r.left < -1)
      })
      .map((e) => `${e.tagName.toLowerCase()}${e.getAttribute('data-testid') ? `[${e.getAttribute('data-testid')}]` : ''}`)
  })
}

const PAGES = [
  ['landing', ROUTES.landing],
  ['marketplace', ROUTES.marketplace],
  ['detalle obra 2', ROUTES.work(DEMO.workId)],
  ['detalle obra 1', ROUTES.work(1)],
  ['publicar', ROUTES.publish],
  ['mis obras', ROUTES.creatorPanel],
  ['mis licencias', ROUTES.buyerPanel],
  ['licencia 1', ROUTES.license(1)],
] as const

test.describe('Layout y header (INC4A)', () => {
  for (const [name, route] of PAGES) {
    test(`S4A-V-02 ${name}: sin overflow horizontal con la wallet conectada (saldo ancho) y sin hijos fuera del viewport`, TAGS.real, async ({ page }, info) => {
      await connectedWith(page, route)
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible({ timeout: 30_000 })
      expect(await hasHorizontalOverflow(page), `${info.project.name} ${route}: scrollWidth > clientWidth`).toBe(false)
      const sw = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth])
      expect(sw[0], `scrollWidth ${sw[0]} vs clientWidth ${sw[1]}`).toBeLessThanOrEqual(sw[1]!)
      expect(await overflowingChildren(page, '[data-testid="site-header"]'), 'hijos del header fuera del viewport').toEqual([])
      expect(await overflowingChildren(page, '[data-testid="site-footer"]'), 'hijos del footer fuera del viewport').toEqual([])
    })
  }

  // Oraculo de D-4A-01: el wizard no desborda en NINGUN paso alcanzable (con seams; nada se firma). Corre en los 7 viewports.
  test('S4A-V-05 /publicar: scrollWidth <= innerWidth en cada paso del wizard (1, 1 con vista previa, 2, 3, 3 con error, 4)', TAGS.mock, async ({ page }, info) => {
    const check = async (label: string) => {
      await page.waitForTimeout(150)
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
      expect(m.sw, `${info.project.name} ${label}: scrollWidth ${m.sw} > innerWidth ${m.iw}`).toBeLessThanOrEqual(m.iw)
      expect(await overflowingChildren(page, '[data-testid="publish-wizard"]'), `${label}: hijos del wizard fuera del viewport`).toEqual([])
    }
    await installWalletMock(page, { address: ACCOUNTS.creator })
    await openPublish(page, { workId: '9' }, { balance: WIDE_BALANCE })
    await expect(page.getByTestId('publish-steps')).toBeVisible()
    await check('paso 1 vacio')
    await page.getByTestId('register-file').setInputFiles({ name: 'obra-con-un-nombre-de-archivo-bastante-largo-para-forzar-el-ancho.png', mimeType: 'image/png', buffer: IMG.png.buffer })
    await expect(page.getByTestId('register-hash')).toHaveText(/^[0-9a-f]{64}$/)
    await page.getByTestId('register-title').fill('Titulo muy largo '.repeat(4))
    await check('paso 1 con archivo, hash y titulo largo')
    await page.getByTestId('register-submit').click()
    await expect(page.getByTestId('consent-form')).toBeVisible({ timeout: 30_000 })
    await check('paso 2 (derechos e IA)')
    await consentToStep3(page)
    await check('paso 3 (condiciones)')
    await page.getByTestId('publish-price').fill('abc')
    await expect(page.getByTestId('publish-price-error')).toBeVisible()
    await check('paso 3 con error de precio')
    await page.getByTestId('publish-price').fill('12.5')
    await expect(page.getByTestId('terms-verification')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await check('paso 3 con terminos listos (hash largo, plantilla)')
    await page.getByTestId('publish-confirm').check()
    await page.getByTestId('publish-submit').click()
    await expect(page.getByTestId('publish-done')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('publish-readback')).toHaveAttribute('data-state', 'ok', { timeout: 30_000 })
    await check('paso 4 (recibo [MOCK])')
  })

  test('S4A-H-01 wallet, saldo e insignia Testnet visibles con el menu cerrado, fuera de site-nav y con un solo nodo wallet-connect', TAGS.real, async ({ page }) => {
    await installWalletMock(page, { address: ACCOUNTS.buyer })
    await installRpcSeam(page, { balance: WIDE_BALANCE })
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('wallet-connect')).toHaveCount(1)
    await expect(page.getByTestId('verify-form')).toHaveCount(1)
    await expect(page.getByTestId('wallet-connect')).toBeVisible()
    await expect(page.getByTestId('network-badge')).toBeVisible()
    await expect(page.getByTestId('network-badge')).toContainText('Testnet')
    await page.getByTestId('wallet-connect').click()
    await expect(page.getByTestId('wallet-balance')).toBeVisible({ timeout: 30_000 })
    for (const id of ['wallet-connect', 'wallet-address', 'wallet-balance', 'network-badge']) {
      expect(await page.getByTestId('site-nav').getByTestId(id).count(), `${id} dentro de site-nav`).toBe(0)
    }
    if (isCompactHeader(page)) {
      await page.getByTestId('menu-toggle').click()
      await expect(page.getByTestId('site-nav')).toBeVisible()
      for (const id of ['wallet-address', 'wallet-balance', 'network-badge']) await expect(page.getByTestId(id), `${id} con el menu abierto`).toBeVisible()
    }
  })

  test('S4A-H-02 nav inline en >= 960 px; menu colapsable en < 960 px con aria-expanded y objetivos >= 44 px', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    const nav = page.getByTestId('site-nav')
    const toggle = page.getByTestId('menu-toggle')
    if (!isCompactHeader(page)) {
      await expect(toggle).toBeHidden()
      await expect(nav).toBeVisible()
      for (const label of ['Marketplace', 'Publicar', 'Mis obras', 'Mis licencias']) await expect(nav.getByRole('link', { name: label })).toBeVisible()
      return
    }
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(nav).toBeHidden()
    const tb = (await toggle.boundingBox())!
    expect(tb.width, 'ancho del boton de menu').toBeGreaterThanOrEqual(44)
    expect(tb.height, 'alto del boton de menu').toBeGreaterThanOrEqual(44)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(nav).toBeVisible()
    const links = nav.getByRole('link')
    expect(await links.count()).toBe(4)
    for (let i = 0; i < 4; i++) expect((await links.nth(i).boundingBox())!.height, `alto del enlace ${i}`).toBeGreaterThanOrEqual(44)
    await nav.getByRole('link', { name: 'Marketplace' }).click() // elegir un enlace cierra el menu y navega
    await expect(page).toHaveURL(/\/marketplace$/)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(nav).toBeHidden()
  })

  test('S4A-H-03 menu movil por teclado: Enter abre, Tab entra al nav, Esc cierra y devuelve el foco al boton', TAGS.real, async ({ page }) => {
    test.skip(!isCompactHeader(page), 'el menu colapsable solo existe en < 960 px (en >= 960 el nav es inline; cubierto por S4A-H-02)')
    await page.goto(ROUTES.landing)
    const toggle = page.getByTestId('menu-toggle')
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => document.activeElement?.closest('#site-nav') !== null), 'el foco entra al nav (sin trampa ni salto)').toBe(true)
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByTestId('site-nav')).toBeHidden()
    expect(await toggle.evaluate((el) => el === document.activeElement), 'foco devuelto al boton de menu').toBe(true)
    await page.keyboard.press('Space')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Space')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  test('S4A-H-04 verificacion compacta: oculta por defecto, Esc devuelve el foco, invalidos sin navegar, valido navega a /licencia/:id', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.license(999999))
    await expect(page.getByTestId('license-not-found')).toBeVisible({ timeout: 30_000 })
    await expect(page.getByTestId('verify-input')).toBeHidden() // ya no es un campo siempre visible
    await openVerify(page)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('verify-input')).toBeHidden()
    const back = isCompactHeader(page) ? 'menu-toggle' : 'verify-toggle'
    expect(await page.getByTestId(back).evaluate((el) => el === document.activeElement), `foco devuelto a ${back}`).toBe(true)
    await openVerify(page)
    for (const bad of ['abc', '0', '-1', '1.5', '']) {
      await page.getByTestId('verify-input').fill(bad)
      await page.getByTestId('verify-submit').click()
      await expect(page.getByTestId('verify-error'), `"${bad}"`).toBeVisible()
      expect(new URL(page.url()).pathname).toBe('/licencia/999999')
    }
    await page.getByTestId('verify-input').fill('1')
    await page.getByTestId('verify-submit').click()
    await expect(page).toHaveURL(/\/licencia\/1$/)
  })

  test('S4A-H-05 el footer abre la verificacion sin duplicar el formulario', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    await page.getByTestId('site-footer').getByRole('button', { name: 'Verificar licencia' }).click()
    await expect(page.getByTestId('verify-input')).toBeVisible()
    await expect(page.getByTestId('verify-form')).toHaveCount(1)
  })

  test('S4A-H-06 logo: variante por banda y proporcion intacta (sin deformar ni recortar)', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    const logo = page.getByTestId('site-logo')
    await expect(logo).toBeVisible()
    await page.waitForFunction(() => (document.querySelector('[data-testid="site-logo"]') as HTMLImageElement | null)?.complete === true)
    const info = await logo.evaluate((el) => {
      const img = el as HTMLImageElement
      const r = img.getBoundingClientRect()
      return { src: img.currentSrc, nw: img.naturalWidth, nh: img.naturalHeight, w: r.width, h: r.height, filter: getComputedStyle(img).filter }
    })
    const vw = page.viewportSize()!.width
    const wantIso = (vw >= 960 && vw < 1180) || vw <= 420
    expect(info.src, `variante del logo a ${vw}`).toContain(wantIso ? '/brand/isotype.svg' : '/brand/logo-horizontal.svg')
    expect(info.src).not.toContain('-dark') // fondo marfil: variante clara
    expect(info.filter).toBe('none')
    const natural = info.nw / info.nh
    const rendered = info.w / info.h
    expect(Math.abs(rendered - natural) / natural, `proporcion renderizada ${rendered.toFixed(3)} vs natural ${natural.toFixed(3)}`).toBeLessThan(0.02)
    if (!wantIso && vw >= 1180) {
      expect(info.w, 'logo 180-210 px en banda A').toBeGreaterThanOrEqual(179)
      expect(info.w).toBeLessThanOrEqual(211)
    }
    if (wantIso) expect(info.w).toBeGreaterThanOrEqual(36)
  })

  // S4A-H-07 (reformulado en D-4B-01). Una sola fila en escritorio es PREFERENCIA (decision del usuario en 4A), no requisito:
  // el ancho de la fuente del sistema varia (Segoe < system-ui de Linux/DejaVu) y no se puede garantizar una fila en todos los SO.
  // Criterio objetivo, medido y no dependiente de la fuente: se suman los anchos NATURALES (logo, nav, wallet, Testnet) mas los
  // huecos de columna y el padding del header. Si la suma entra en el ancho del header => EXIGE una sola fila (altura <= 90 px,
  // centros alineados). Si no entra => EXIGE como maximo 2 filas ordenadas: logo y nav arriba; wallet y Testnet abajo, a la
  // derecha y en la misma banda; sin solape; altura <= 140 px; saldo completo; sin overflow. El test no se debilita: el caso
  // "entra" mantiene los umbrales originales y el caso "no entra" agrega orden y cotas que antes no existian.
  test('S4A-H-07 header: una fila si el contenido entra; si no, dos filas ordenadas (logo+nav arriba, wallet+Testnet abajo a la derecha)', TAGS.real, async ({ page }, info) => {
    test.skip(isCompactHeader(page), 'el criterio de filas aplica desde 960 px (UX-SPEC 2.1/2.1b)')
    await connectedWith(page, ROUTES.landing)
    const m = await page.evaluate(() => {
      const q = (id: string) => (document.querySelector(`[data-testid="${id}"]`) as HTMLElement).getBoundingClientRect()
      const hdr = document.querySelector('[data-testid="site-header"]') as HTMLElement
      const inner = hdr.querySelector('.header__inner') as HTMLElement
      const ics = getComputedStyle(inner)
      const logo = q('site-logo'), nav = (hdr.querySelector('.header__nav') as HTMLElement).getBoundingClientRect()
      const wal = (hdr.querySelector('.header__wallet') as HTMLElement).getBoundingClientRect()
      const net = q('network-badge'), bal = q('wallet-balance')
      const logoBox = (hdr.querySelector('.header__logo') as HTMLElement).getBoundingClientRect()
      const gap = parseFloat(ics.columnGap) || 0
      const avail = inner.clientWidth - parseFloat(ics.paddingLeft) - parseFloat(ics.paddingRight)
      const natural = logoBox.width + nav.width + wal.width + net.width + 3 * gap
      const rg = document.createRange(); rg.selectNodeContents(document.querySelector('[data-testid="wallet-balance"]')!)
      return { h: hdr.getBoundingClientRect().height, avail, natural, gap, logo, nav, wal, net, bal, balNatural: rg.getBoundingClientRect().width, vw: document.documentElement.clientWidth, docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, balText: (document.querySelector('[data-testid="wallet-balance"]') as HTMLElement).innerText }
    })
    const mid = (r: { top: number; height: number }) => r.top + r.height / 2
    const ctx = `${info.project.name} h=${m.h.toFixed(0)} natural=${m.natural.toFixed(0)} avail=${m.avail.toFixed(0)}`
    expect(m.balText, ctx).toMatch(/Saldo: .+ XLM$/)
    expect(m.bal.width + 0.5, `${ctx}: saldo completo`).toBeGreaterThanOrEqual(m.balNatural)
    expect(m.docOverflow, `${ctx}: overflow`).toBeLessThanOrEqual(1)
    const fits = m.natural <= m.avail
    if (fits) {
      expect(m.h, `${ctx}: entra => una fila (<= 90)`).toBeLessThanOrEqual(90)
      const cs = [m.logo, m.bal, m.net].map(mid)
      expect(Math.max(...cs) - Math.min(...cs), `${ctx}: centros alineados`).toBeLessThan(30)
    } else {
      expect(m.h, `${ctx}: no entra => <= 2 filas (<= 140)`).toBeLessThanOrEqual(140)
      // fila 1: logo y nav alineados; lo que baje a la fila 2 (wallet y/o Testnet) va a la DERECHA y nunca queda huerfano a la izquierda
      expect(Math.abs(mid(m.logo) - mid(m.nav)), `${ctx}: logo y nav en la misma fila`).toBeLessThan(30)
      const walBelow = m.wal.top >= m.nav.bottom - 1
      const netBelow = m.net.top >= m.nav.bottom - 1
      if (netBelow) expect(m.net.right, `${ctx}: Testnet en la fila 2 debe quedar a la derecha (no huerfano a la izquierda; left=${m.net.left.toFixed(0)})`).toBeGreaterThan(m.vw * 0.8)
      if (walBelow) {
        expect(m.wal.left, `${ctx}: wallet en la fila 2 a la derecha`).toBeGreaterThan(m.vw * 0.3)
        expect(Math.abs(mid(m.wal) - mid(m.net)), `${ctx}: wallet y Testnet en la misma fila`).toBeLessThan(30)
      } else {
        expect(m.wal.left, `${ctx}: wallet no pisa al nav`).toBeGreaterThanOrEqual(m.nav.right - 0.5)
      }
    }
  })

  // Oraculo de D-4A-05 (hallado en la revision visual de la ronda 1): con la wallet conectada, los elementos del header no se
  // solapan entre si y los enlaces del nav no se parten en dos lineas (>= 960 px). Corre en los 7 viewports.
  test('S4A-H-11 header con wallet conectada: sin solapamiento entre elementos y enlaces del nav en una sola linea', TAGS.real, async ({ page }, info) => {
    await connectedWith(page, ROUTES.marketplace)
    if (isCompactHeader(page)) await page.getByTestId('menu-toggle').click()
    const r = await page.evaluate(() => {
      const hdr = document.querySelector('[data-testid="site-header"]')!
      const sels = ['.header__logo', '[data-testid="site-nav"] a', '[data-testid="verify-toggle"]', '[data-testid="wallet-balance"]', '[data-testid="wallet-address"]', '[data-testid="wallet-connect"]', '[data-testid="wallet-disconnect"]', '[data-testid="network-badge"]', '[data-testid="menu-toggle"]']
      const items: { n: string; r: DOMRect }[] = []
      for (const sel of sels) hdr.querySelectorAll(sel).forEach((e, i) => {
        const b = e.getBoundingClientRect(); const cs = getComputedStyle(e)
        if (b.width > 0 && b.height > 0 && cs.visibility !== 'hidden') items.push({ n: `${sel}#${i}(${(e.textContent ?? '').trim().slice(0, 14)})`, r: b })
      })
      const overlaps: string[] = []
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i]!.r, b = items[j]!.r
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (w > 1 && h > 1) overlaps.push(`${items[i]!.n} x ${items[j]!.n} (${w.toFixed(0)}x${h.toFixed(0)})`)
      }
      const wrapped = [...hdr.querySelectorAll('[data-testid="site-nav"] a')].filter((a) => { const rg = document.createRange(); rg.selectNodeContents(a); return new Set([...rg.getClientRects()].map((q) => Math.round(q.top))).size > 1 }).map((a) => (a.textContent ?? '').trim())
      return { overlaps, wrapped }
    })
    expect.soft(r.overlaps, `${info.project.name}: solapamientos en el header`).toEqual([])
    if (!isCompactHeader(page)) expect.soft(r.wrapped, `${info.project.name}: enlaces del nav partidos en dos lineas`).toEqual([])
  })

  test('S4A-V-04 foco visible: cada control alcanzado con Tab tiene anillo >= 2 px y contraste >= 3:1 con su fondo', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.marketplace)
    await expect(page.getByTestId('listing-card').first()).toBeVisible({ timeout: 30_000 })
    const bad: string[] = []
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      const r = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return null
        const cs = getComputedStyle(el)
        const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number)
        const lum = (c: number[]) => {
          const f = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
          return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!)
        }
        let bg: number[] = [255, 255, 255]
        // El anillo se dibuja FUERA del control (outline-offset): se mide contra la superficie que lo rodea, no contra el relleno del control.
        for (let n: HTMLElement | null = el.parentElement; n; n = n.parentElement) {
          const b = parse(getComputedStyle(n).backgroundColor)
          if (b.length >= 3 && (b.length === 3 || b[3]! > 0.99)) { bg = b; break }
        }
        const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2
        const L1 = lum(parse(cs.outlineColor)), L2 = lum(bg)
        const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
        return { desc: `${el.tagName.toLowerCase()}${el.getAttribute('data-testid') ? `[${el.getAttribute('data-testid')}]` : ''}`, outline, shadow: cs.boxShadow !== 'none', ratio }
      })
      if (!r) continue
      if (!(r.outline || r.shadow)) bad.push(`${r.desc}: sin anillo`)
      else if (r.outline && r.ratio < 3) bad.push(`${r.desc}: contraste del anillo ${r.ratio.toFixed(2)}`)
    }
    expect(bad, bad.join('\n')).toEqual([])
  })

  test('S4A-H-08 orden de foco = orden visual en el header: skip link, logo, luego nav (>= 960) o menu (< 960), y la wallet DESPUES', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    await page.waitForLoadState('networkidle')
    const seq: string[] = []
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab')
      seq.push(await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el) return ''
        if (el.classList.contains('skip')) return 'skip'
        if (el.classList.contains('header__logo')) return 'logo'
        return el.getAttribute('data-testid') ?? `${el.tagName.toLowerCase()}:${(el.textContent ?? '').trim().slice(0, 20)}`
      }))
    }
    expect(seq.slice(0, 2), seq.join(' > ')).toEqual(['skip', 'logo'])
    const iWallet = seq.indexOf('wallet-connect')
    const iNav = seq.findIndex((s) => s === 'menu-toggle' || s === 'a:Marketplace')
    expect(iWallet, `wallet-connect en la secuencia: ${seq.join(' > ')}`).toBeGreaterThan(-1)
    expect(iNav, `nav/menu en la secuencia: ${seq.join(' > ')}`).toBeGreaterThan(-1)
    // Visualmente la wallet va a la derecha del nav (>= 960) y en la franja inferior (< 960): debe recibir el foco despues.
    expect(iNav, 'nav/menu antes que la wallet (orden visual)').toBeLessThan(iWallet)
  })

  test('S4A-H-09 favicon: svg e ico responden 200 y no son HTML', TAGS.real, async ({ page }) => {
    await page.goto(ROUTES.landing)
    const hrefs = await page.$$eval('link[rel~="icon"]', (ls) => ls.map((l) => (l as HTMLLinkElement).href))
    expect(hrefs.length, 'link rel=icon').toBeGreaterThanOrEqual(2)
    expect(await page.$eval('meta[name="theme-color"]', (m) => m.getAttribute('content'))).toBe('#182B27')
    for (const href of hrefs) {
      const res = await page.request.get(href)
      expect(res.status(), href).toBe(200)
      expect(res.headers()['content-type'] ?? '', href).not.toMatch(/text\/html/)
      const body = await res.body()
      if (href.endsWith('.ico')) expect([...body.subarray(0, 4)], 'cabecera ICO').toEqual([0, 0, 1, 0])
      if (href.endsWith('.svg')) expect(body.toString('utf8', 0, 300)).toContain('<svg')
    }
  })

  test('S4A-H-10 todo recurso es local: solo el origen de la app y la RPC de testnet (sin fuentes, CDN ni imagenes externas)', TAGS.real, async ({ page }) => {
    const hosts = new Set<string>()
    page.on('request', (r) => { if (/^https?:/.test(r.url())) hosts.add(new URL(r.url()).host) })
    for (const r of [ROUTES.landing, ROUTES.marketplace, ROUTES.work(DEMO.workId)]) {
      await page.goto(r)
      await page.waitForLoadState('networkidle')
    }
    const origin = new URL(page.url()).host
    expect([...hosts].filter((h) => h !== origin && h !== 'soroban-testnet.stellar.org')).toEqual([])
  })
})
