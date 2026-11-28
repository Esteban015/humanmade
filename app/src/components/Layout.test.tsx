// DEF-A11Y-1 (vigente): el nombre accesible de un enlace/boton debe incluir su texto visible (WCAG 2.5.3, regla axe
// label-content-name-mismatch). Inc 4A: el enlace del logo lleva aria-label "HumanMade, ir al inicio" (spec 2.1) y su
// contenido visible es el <img alt="HumanMade">: el aria-label EMPIEZA por ese texto, asi que no hay desajuste.
// Ademas: una sola instancia DOM de WalletBox y VerifyForm, y wallet/saldo/Testnet fuera del menu colapsable.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { mockWallet } from '../test/walletCtx'
import { WalletContext } from '../wallet/walletContext'
import { Header, Footer } from './Layout'

const renderHeader = (over: Parameters<typeof mockWallet>[0] = { status: 'disconnected', address: null }) =>
  renderToStaticMarkup(
    <WalletContext.Provider value={mockWallet(over)}>
      <Header route={{ name: 'home' }} />
    </WalletContext.Provider>,
  )

const count = (html: string, needle: string) => html.split(needle).length - 1

describe('Layout / accesibilidad del nombre', () => {
  it('el enlace del logo tiene aria-label que contiene el texto visible (alt del logo)', () => {
    const html = renderHeader()
    const link = html.match(/<a [^>]*class="header__logo"[^>]*>/)?.[0] ?? ''
    expect(link).not.toBe('')
    const label = link.match(/aria-label="([^"]*)"/)?.[1] ?? ''
    expect(label).toBe('HumanMade, ir al inicio')
    const alt = html.match(/<img [^>]*data-testid="site-logo"[^>]*>/)?.[0] ?? ''
    expect(alt).toContain('alt="HumanMade"')
    expect(label.startsWith('HumanMade')).toBe(true)
  })

  it('el logo conserva la relacion de aspecto declarada (190x57) y no se deforma con filtros', () => {
    const html = renderHeader()
    expect(html).toContain('width="190"')
    expect(html).toContain('height="57"')
    expect(html).toContain('/brand/logo-horizontal.svg')
    expect(html).not.toContain('logo-horizontal-dark')
  })

  it('footer: logo oscuro sobre bosque y eslogan en ingles', () => {
    const html = renderToStaticMarkup(
      <WalletContext.Provider value={mockWallet()}>
        <Footer />
      </WalletContext.Provider>,
    )
    expect(html).toContain('/brand/logo-horizontal-dark.svg')
    expect(html).toContain('<p lang="en"')
    expect(html).toContain('Human creativity. Fair compensation.')
  })
})

describe('Header: orden del DOM = orden visual (WCAG 2.4.3)', () => {
  it('logo, menu, nav (con verificacion) y al final la wallet', () => {
    const html = renderHeader()
    const at = (needle: string) => html.indexOf(needle)
    const order = ['class="header__logo"', 'data-testid="menu-toggle"', 'id="site-nav"', 'data-testid="verify-toggle"', 'class="header__wallet"', 'data-testid="wallet-connect"']
    const pos = order.map(at)
    expect(pos.every((p) => p >= 0)).toBe(true)
    expect([...pos].sort((a, b) => a - b)).toEqual(pos)
  })
})

describe('Header: una sola instancia y wallet fuera del menu', () => {
  it('una sola instancia de wallet-connect, de verify-form y del grupo de wallet', () => {
    const html = renderHeader()
    expect(count(html, 'data-testid="wallet-connect"')).toBe(1)
    expect(count(html, 'data-testid="verify-form"')).toBe(1)
    expect(count(html, 'data-testid="verify-input"')).toBe(1)
    expect(count(html, 'role="group"')).toBe(1)
  })

  it('wallet, saldo y Testnet quedan fuera de #site-nav (y siempre visibles)', () => {
    for (const over of [{ status: 'disconnected' as const, address: null }, {}]) {
      const html = renderHeader(over)
      const nav = html.match(/<nav id="site-nav"[\s\S]*?<\/nav>/)?.[0] ?? ''
      expect(nav).not.toBe('')
      expect(nav).not.toContain('wallet-connect')
      expect(nav).not.toContain('wallet-address')
      expect(nav).not.toContain('wallet-balance')
      expect(nav).not.toContain('network-badge')
      expect(html).toContain('data-testid="network-badge"')
      expect(html).toContain('Testnet')
    }
  })

  it('menu: boton con aria-expanded/aria-controls y panel cerrado con hidden', () => {
    const html = renderHeader()
    const btn = html.match(/<button[^>]*data-testid="menu-toggle"[^>]*>/)?.[0] ?? ''
    expect(btn).toContain('aria-expanded="false"')
    expect(btn).toContain('aria-controls="site-nav"')
    expect(html.match(/<nav id="site-nav"[^>]*>/)?.[0]).toContain('hidden')
  })

  it('verificacion compacta: toggle cerrado y formulario con hidden; Inicio no esta en el menu', () => {
    const html = renderHeader()
    expect(html).toContain('data-testid="verify-toggle"')
    expect(html.match(/<div id="verify-pop"[^>]*>/)?.[0]).toContain('hidden')
    const nav = html.match(/<nav id="site-nav"[\s\S]*?<\/nav>/)?.[0] ?? ''
    expect(nav).not.toContain('href="/"')
    for (const href of ['/marketplace', '/publicar', '/panel/creador', '/panel/comprador']) expect(nav).toContain(`href="${href}"`)
  })

  it('estado activo con aria-current="page"', () => {
    const html = renderToStaticMarkup(
      <WalletContext.Provider value={mockWallet()}>
        <Header route={{ name: 'marketplace' }} />
      </WalletContext.Provider>,
    )
    expect(html).toMatch(/href="\/marketplace"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/marketplace"/)
  })
})

// Ningun .tsx puede anteponer un nombre distinto al texto visible en un enlace de marca (patron del defecto original).
function walk(d: string): string[] {
  return readdirSync(d).flatMap((f) => {
    const p = join(d, f)
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.tsx') && !p.endsWith('.test.tsx') ? [p] : []
  })
}
describe('aria-label con el patron del defecto', () => {
  it('ningun componente antepone un nombre distinto al texto visible en un enlace de marca', () => {
    const bad = walk(join(__dirname, '..')).filter((p) => /aria-label=\{`\$\{t\('brand\.name'\)\}:/.test(readFileSync(p, 'utf8')))
    expect(bad).toEqual([])
  })
})
