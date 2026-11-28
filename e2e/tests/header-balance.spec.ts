import { test, expect, TAGS } from '../support/fixtures'
import { ACCOUNTS } from '../support/env'
import { ROUTES } from '../support/routes'
import { installWalletMock } from '../support/wallet-mock'
import { installRpcSeam } from '../support/rpc-mock'

// Oraculo de regresion de D-4A-06 (INC4A-QA-05): con la wallet conectada, el saldo del header NO puede quedar truncado
// («S…»), con scroll interno, tapado ni solapado por sus vecinos, en ningun ancho entre 360 y 1920 px.
// Corre SOLO en el proyecto desktop-1440 (ver playwright.config.ts) y fija su propio viewport con setViewportSize.
// Lecturas de testnet reales para la pagina; el saldo viene del seam (mock) y nada se firma.

const WIDTHS = [360, 390, 768, 1024, 1180, 1280, 1440, 1536, 1920] as const
// stroops -> texto esperado (formatXlm: coma decimal, sin ceros finales)
const BALANCES = [
  { stroops: '0', text: '0' },
  { stroops: '50000000', text: '5' },
  { stroops: '99897248629', text: '9989,7248629' },
  { stroops: '199893692427', text: '19989,3692427' },
] as const

type P = import('@playwright/test').Page

const HEADER_SELS = [
  '.header__logo',
  '[data-testid="site-nav"] a',
  '[data-testid="verify-toggle"]',
  '[data-testid="wallet-balance"]',
  '[data-testid="wallet-address"]',
  '[data-testid="wallet-connect"]',
  '[data-testid="network-badge"]',
  '[data-testid="menu-toggle"]',
  '.wallet__ctl button',
]

/** Solape de cajas (> 0,5 px en ambos ejes) entre TODOS los elementos visibles del header, y hijos fuera del viewport. */
async function headerGeometry(page: P) {
  return page.evaluate((sels) => {
    const hdr = document.querySelector('[data-testid="site-header"]')!
    const vw = document.documentElement.clientWidth
    const items: { n: string; r: DOMRect }[] = []
    const seen = new Set<Element>()
    for (const sel of sels) {
      hdr.querySelectorAll(sel).forEach((e, i) => {
        if (seen.has(e)) return
        seen.add(e)
        const b = e.getBoundingClientRect()
        const cs = getComputedStyle(e)
        if (b.width > 0 && b.height > 0 && cs.visibility !== 'hidden') items.push({ n: `${sel}#${i}(${(e.textContent ?? '').trim().slice(0, 16)})`, r: b })
      })
    }
    const overlaps: string[] = []
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i]!.r
        const b = items[j]!.r
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (w > 0.5 && h > 0.5) overlaps.push(`${items[i]!.n} x ${items[j]!.n} (${w.toFixed(1)}x${h.toFixed(1)})`)
      }
    }
    const outside = items.filter((x) => x.r.right > vw + 0.5 || x.r.left < -0.5).map((x) => `${x.n} [${x.r.left.toFixed(1)},${x.r.right.toFixed(1)}] vw=${vw}`)
    return { overlaps, outside, docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }
  }, HEADER_SELS)
}

/** Medidas del saldo: cw/sw propios, ancho natural del texto (Range), overflow computado, recorte por ancestros y tapado. */
async function balanceMetrics(page: P) {
  return page.evaluate(() => {
    const el = document.querySelector('[data-testid="wallet-balance"]') as HTMLElement
    const cs = getComputedStyle(el)
    const rg = document.createRange()
    rg.selectNodeContents(el)
    const natural = rg.getBoundingClientRect()
    const box = el.getBoundingClientRect()
    const clippedBy: string[] = []
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const pc = getComputedStyle(p)
      if (pc.overflowX !== 'visible' || pc.overflowY !== 'visible') {
        const pb = p.getBoundingClientRect()
        if (box.left < pb.left - 0.5 || box.right > pb.right + 0.5 || box.top < pb.top - 0.5 || box.bottom > pb.bottom + 0.5) {
          clippedBy.push(`${p.tagName.toLowerCase()}.${p.className}`)
        }
      }
    }
    const cx = natural.left + natural.width / 2
    const cy = natural.top + natural.height / 2
    const top = document.elementFromPoint(cx, cy)
    const vw = document.documentElement.clientWidth
    return {
      cw: el.clientWidth,
      sw: el.scrollWidth,
      boxW: box.width,
      naturalW: natural.width,
      textOverflow: cs.textOverflow,
      overflowX: cs.overflowX,
      visibleText: el.innerText,
      clippedBy,
      coveredBy: top && !el.contains(top) ? `${top.tagName.toLowerCase()}.${top.className}` : null,
      left: box.left,
      right: box.right,
      vw,
    }
  })
}

async function connectedHeader(page: P, stroops: string) {
  await installWalletMock(page, { address: ACCOUNTS.buyer })
  await installRpcSeam(page, { balance: stroops })
  await page.goto(ROUTES.marketplace)
  await page.getByTestId('wallet-connect').click()
  await expect(page.getByTestId('wallet-address')).toBeVisible()
  await expect(page.getByTestId('wallet-balance')).toBeVisible({ timeout: 30_000 })
}

test.describe('D-4A-06: saldo del header (oraculo de regresion)', () => {
  for (const w of WIDTHS) {
    for (const b of BALANCES) {
      test(`S4A-BAL ${w}px saldo ${b.text} XLM: completo, sin truncar, sin solape`, TAGS.real, async ({ page }) => {
        await page.setViewportSize({ width: w, height: 900 })
        await connectedHeader(page, b.stroops)
        await page.waitForTimeout(250)
        await expect(page.getByTestId('wallet-balance')).toBeVisible()
        const m = await balanceMetrics(page)
        const ctx = `${w}px saldo ${b.text}: cw=${m.cw} sw=${m.sw} boxW=${m.boxW.toFixed(1)} naturalW=${m.naturalW.toFixed(1)}`

        // HB_LOG=1: imprime una linea por caso (para tablas de evidencia)
        if (process.env.HB_LOG) {
          const gg = await headerGeometry(page)
          console.log(`HB|${w}|${b.text}|cw=${m.cw}|sw=${m.sw}|natural=${m.naturalW.toFixed(1)}|box=${m.boxW.toFixed(1)}|solapes=${gg.overlaps.length}|text=${m.visibleText}`)
        }
        // texto visible completo (no solo presente en el DOM)
        expect(m.visibleText, ctx).toContain(`Saldo: ${b.text} XLM`)
        expect(m.visibleText.trim().endsWith('XLM'), `${ctx}: el texto termina en XLM`).toBe(true)
        // no truncado ni con scroll interno
        expect(m.sw, `${ctx}: scrollWidth > clientWidth`).toBeLessThanOrEqual(m.cw)
        // el estilo no puede ocultar texto con elipsis ni recortar
        expect(m.textOverflow, `${ctx}: text-overflow`).not.toBe('ellipsis')
        expect(m.overflowX === 'visible' || m.sw <= m.cw, `${ctx}: overflow-x ${m.overflowX}`).toBe(true)
        // ancho util >= ancho natural del texto (0,5 px de tolerancia de subpixel)
        expect(m.boxW + 0.5, `${ctx}: ancho util < ancho natural`).toBeGreaterThanOrEqual(m.naturalW)
        expect(m.cw + 0.5, `${ctx}: clientWidth < ancho natural`).toBeGreaterThanOrEqual(Math.floor(m.naturalW))
        // ningun ancestro con overflow lo recorta, nada lo tapa y esta dentro del viewport
        expect(m.clippedBy, `${ctx}: recortado por ancestro`).toEqual([])
        expect(m.coveredBy, `${ctx}: tapado por otro elemento`).toBeNull()
        expect(m.left, `${ctx}: fuera del viewport (izq)`).toBeGreaterThanOrEqual(-0.5)
        expect(m.right, `${ctx}: fuera del viewport (der)`).toBeLessThanOrEqual(m.vw + 0.5)
        // sin solape con ningun vecino ni overflow del documento
        const g = await headerGeometry(page)
        expect(g.overlaps, `${ctx}: solapes`).toEqual([])
        expect(g.outside, `${ctx}: elementos fuera del viewport`).toEqual([])
        expect(g.docOverflow, `${ctx}: overflow horizontal del documento`).toBeLessThanOrEqual(1)
      })
    }
  }

  // En banda compacta (< 960 px) con el menu ABIERTO el header tampoco debe solapar ni desbordar.
  for (const w of [360, 390, 768] as const) {
    test(`S4A-BAL ${w}px menu abierto con saldo 19989,3692427: sin solape y saldo completo`, TAGS.real, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 })
      await connectedHeader(page, '199893692427')
      await page.getByTestId('menu-toggle').click()
      await expect(page.getByTestId('site-nav')).toBeVisible()
      await page.waitForTimeout(250)
      const m = await balanceMetrics(page)
      expect(m.visibleText).toContain('Saldo: 19989,3692427 XLM')
      expect(m.sw).toBeLessThanOrEqual(m.cw)
      expect(m.coveredBy).toBeNull()
      const g = await headerGeometry(page)
      expect(g.overlaps, 'solapes').toEqual([])
      expect(g.outside, 'fuera del viewport').toEqual([])
      expect(g.docOverflow).toBeLessThanOrEqual(1)
    })
  }
})

// Bordes de banda del header (959/960, 1179/1180, 1263/1264, 1439/1440) con el mayor saldo realista (19989,3692427 XLM).
test.describe('D-4A-06: bordes de banda con saldo realista', () => {
  for (const w of [959, 960, 961, 1000, 1179, 1263, 1264, 1439] as const) {
    test(`S4A-BAL-EDGE ${w}px saldo 19989,3692427 XLM: completo y sin solape`, TAGS.real, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 })
      await connectedHeader(page, '199893692427')
      await page.waitForTimeout(250)
      const m = await balanceMetrics(page)
      const g = await headerGeometry(page)
      expect(m.visibleText).toContain('Saldo: 19989,3692427 XLM')
      expect(m.sw).toBeLessThanOrEqual(m.cw)
      expect(m.boxW + 0.5).toBeGreaterThanOrEqual(m.naturalW)
      expect(m.coveredBy).toBeNull()
      expect(g.overlaps, `${w}px: solapes`).toEqual([])
      expect(g.outside, `${w}px: fuera del viewport`).toEqual([])
      expect(g.docOverflow).toBeLessThanOrEqual(1)
    })
  }
})

// Saldo extremo 999999999,9999999 XLM (tope teorico del campo; inalcanzable en testnet: Friendbot da 10.000 XLM).
// D-4A-07 (solape residual a 960-970 px) CERRADO en D-4B-01: el header ahora hace wrap a dos filas en vez de solapar, y los
// seis casos 960-970 son estrictos como el resto (sin test.fail).
test.describe('D-4A-07: saldo extremo 999999999,9999999 XLM', () => {
  const run = async (page: P, w: number) => {
    await page.setViewportSize({ width: w, height: 900 })
    await connectedHeader(page, '9999999999999999')
    await page.waitForTimeout(250)
    const m = await balanceMetrics(page)
    const g = await headerGeometry(page)
    if (process.env.HB_LOG) console.log(`HBX|${w}|cw=${m.cw}|sw=${m.sw}|natural=${m.naturalW.toFixed(1)}|solapes=${g.overlaps.join(' ; ') || 'ninguno'}|docOverflow=${g.docOverflow}`)
    expect(m.visibleText).toContain('Saldo: 999999999,9999999 XLM')
    expect(m.sw).toBeLessThanOrEqual(m.cw)
    expect(m.coveredBy).toBeNull()
    expect(g.docOverflow).toBeLessThanOrEqual(1)
    expect(g.overlaps, `${w}px: solapes`).toEqual([])
  }
  for (const w of [960, 962, 964, 966, 968, 970, 972, 980, 1024, 1100, 1179, 1180, 1264, 1280, 1440, 1920] as const) {
    test(`S4A-BAL-EXT ${w}px: completo, sin solape`, TAGS.real, async ({ page }) => {
      await run(page, w)
    })
  }
})

// D-4B-01: cobertura cross-font. El CI corre en Linux, donde system-ui es mas ancho que Segoe UI (Windows). Se fuerza una
// fuente ancha (Verdana o DejaVu Sans, la ancha de Ubuntu) para que el gate detecte en Windows el defecto que antes solo
// aparecia en CI. 0 solapes, saldo completo, sin overflow en 960-1920 con los dos saldos realistas.
const WIDE_FONT = ":root{--font-sans: Verdana, 'DejaVu Sans', sans-serif !important}"
test.describe('D-4B-01: fuente ancha (Verdana / DejaVu Sans) con wallet conectada', () => {
  for (const w of [960, 1000, 1024, 1100, 1180, 1264, 1280, 1366, 1440, 1536, 1920] as const) {
    for (const b of [BALANCES[2], BALANCES[3]]) {
      test(`S4B-FONT ${w}px saldo ${b.text} XLM: sin solape, saldo completo, sin overflow`, TAGS.real, async ({ page }) => {
        await page.setViewportSize({ width: w, height: 900 })
        await connectedHeader(page, b.stroops)
        await page.addStyleTag({ content: WIDE_FONT })
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(300)
        const ff = await page.getByTestId('wallet-balance').evaluate((e) => getComputedStyle(e).fontFamily)
        expect(ff, 'la fuente ancha se aplico').toMatch(/Verdana|DejaVu/)
        const m = await balanceMetrics(page)
        const g = await headerGeometry(page)
        const hh = (await page.getByTestId('site-header').boundingBox())!.height
        const ctx = `${w}px ${b.text} (${ff}): header ${hh.toFixed(0)}px naturalW=${m.naturalW.toFixed(1)}`
        expect(m.visibleText, ctx).toContain(`Saldo: ${b.text} XLM`)
        expect(m.sw, ctx).toBeLessThanOrEqual(m.cw)
        expect(m.boxW + 0.5, ctx).toBeGreaterThanOrEqual(m.naturalW)
        expect(m.coveredBy, ctx).toBeNull()
        expect(m.clippedBy, ctx).toEqual([])
        expect(g.overlaps, `${ctx}: solapes`).toEqual([])
        expect(g.outside, `${ctx}: fuera del viewport`).toEqual([])
        expect(g.docOverflow, `${ctx}: overflow`).toBeLessThanOrEqual(1)
        expect(hh, `${ctx}: altura acotada`).toBeLessThanOrEqual(140)
        // orden: si Testnet baja a una segunda fila, queda alineado a la derecha (no huerfano a la izquierda)
        const nr = await page.evaluate(() => {
          const nav = (document.querySelector('.header__nav') as HTMLElement).getBoundingClientRect()
          const net = (document.querySelector('[data-testid="network-badge"]') as HTMLElement).getBoundingClientRect()
          return { below: net.top >= nav.bottom - 1, right: net.right, vw: document.documentElement.clientWidth }
        })
        if (nr.below) expect(nr.right, `${ctx}: Testnet en fila 2 debe ir a la derecha`).toBeGreaterThan(nr.vw * 0.8)
      })
    }
  }
})

test.describe('D-4A-06: header SIN wallet conectada (mismos anchos)', () => {
  for (const w of WIDTHS) {
    test(`S4A-BAL-NOWALLET ${w}px: sin solape ni overflow; Testnet, nav y verificador accesibles`, TAGS.real, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 })
      await page.goto(ROUTES.marketplace)
      await expect(page.getByTestId('wallet-connect')).toBeVisible()
      await expect(page.getByTestId('network-badge')).toBeVisible()
      await expect(page.getByTestId('network-badge')).toContainText('Testnet')
      if (w < 960) {
        await expect(page.getByTestId('menu-toggle')).toBeVisible()
        await page.getByTestId('menu-toggle').click()
        await expect(page.getByTestId('site-nav')).toBeVisible()
        await expect(page.getByTestId('verify-input')).toBeVisible()
      } else {
        await expect(page.getByTestId('menu-toggle')).toBeHidden()
        await expect(page.getByTestId('site-nav')).toBeVisible()
        // verificador accesible por nombre (texto visible o solo icono con nombre accesible)
        await expect(page.getByTestId('site-header').getByRole('button', { name: /Verificar licencia/ })).toBeVisible()
        await page.getByTestId('verify-toggle').click()
        await expect(page.getByTestId('verify-input')).toBeVisible()
        await page.keyboard.press('Escape')
      }
      const links = page.getByTestId('site-nav').locator('a')
      const n = await links.count()
      expect(n, 'enlaces del nav').toBeGreaterThanOrEqual(4)
      for (let i = 0; i < n; i++) await expect(links.nth(i)).toBeVisible()
      const g = await headerGeometry(page)
      expect(g.overlaps, `${w}px sin wallet: solapes`).toEqual([])
      expect(g.outside, `${w}px sin wallet: fuera del viewport`).toEqual([])
      expect(g.docOverflow, `${w}px sin wallet: overflow del documento`).toBeLessThanOrEqual(1)
    })
  }
})

// D-4A-08 (hallado en QA-05): el logo no puede quedar deformado/letterboxed en ningun ancho. Si se sirve la variante horizontal
// (proporcion ~3:1) su caja debe conservar esa proporcion; si es el isotipo (1:1), tambien.
test.describe('D-4A-08: logo del header por ancho', () => {
  for (const w of [360, 420, 421, 768, 959, 960, 1000, 1179, 1180, 1200, 1230, 1263, 1264, 1280, 1440, 1920] as const) {
    test(`S4A-LOGO ${w}px: variante servida y caja con la proporcion del archivo`, TAGS.real, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 })
      await page.goto(ROUTES.marketplace)
      await expect(page.getByTestId('wallet-connect')).toBeVisible()
      await page.waitForTimeout(300)
      const r = await page.getByTestId('site-logo').evaluate((e: HTMLImageElement) => {
        const b = e.getBoundingClientRect()
        return { src: e.currentSrc, w: b.width, h: b.height, nw: e.naturalWidth, nh: e.naturalHeight }
      })
      const horizontal = r.src.includes('horizontal')
      const expected = horizontal ? r.nw / r.nh : 1
      const ctx = `${w}px ${r.src.split('/').pop()}: caja ${r.w.toFixed(0)}x${r.h.toFixed(0)}, natural ${r.nw}x${r.nh}`
      expect(Math.abs(r.w / r.h - expected) / expected, `${ctx}: proporcion de la caja distinta de la del archivo (letterbox)`).toBeLessThan(0.1)
      expect(r.h, `${ctx}: altura minima legible`).toBeGreaterThanOrEqual(horizontal ? 36 : 32)
    })
  }
})
