// DEF-A11Y-1: el nombre accesible del enlace de marca debe incluir el texto visible (WCAG 2.5.3, regla axe
// label-content-name-mismatch). Ademas, ningun aria-label de un <a>/<button> puede omitir su texto visible.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { mockWallet } from '../test/walletCtx'
import { WalletContext } from '../wallet/walletContext'
import { Header } from './Layout'

describe('Layout / accesibilidad del nombre', () => {
  it('el enlace de marca no tiene aria-label que difiera del texto visible', () => {
    const html = renderToStaticMarkup(
      <WalletContext.Provider value={mockWallet({ status: 'disconnected', address: null })}>
        <Header route={{ name: 'home' }} />
      </WalletContext.Provider>,
    )
    const brand = html.match(/<a [^>]*class="brand"[^>]*>/)?.[0] ?? ''
    expect(brand).not.toBe('')
    expect(brand).not.toContain('aria-label')
  })

  it('fuente: el aria-label del enlace de marca no reaparece', () => {
    const src = readFileSync(join(__dirname, 'Layout.tsx'), 'utf8')
    expect(src).not.toMatch(/className="brand"[^>]*aria-label/)
  })
})

// Revisa que ningun .tsx use aria-label con `brand.name` (patron del defecto) fuera de tests.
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
