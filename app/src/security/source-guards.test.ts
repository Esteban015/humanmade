// Guardas por grep sobre el codigo fuente (guia INC3 sec. 12.5, 10.4, 11 y sec. 9).
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const SRC = join(process.cwd(), 'src')
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}
const files = walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.test.ts') && !f.endsWith('.test.tsx'))
const rel = (f: string) => relative(SRC, f).replace(/\\/g, '/')
const hits = (re: RegExp, exclude: (r: string) => boolean = () => false) =>
  files.filter((f) => !exclude(rel(f))).filter((f) => re.test(readFileSync(f, 'utf8'))).map(rel)

describe('guardas de codigo', () => {
  it('sin dangerouslySetInnerHTML / innerHTML / insertAdjacentHTML en el codigo de la app', () => {
    expect(hits(/dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML/, (r) => r.startsWith('contract/src/'))).toEqual([])
  })
  it('ningun codigo lee location.search / location.hash / URLSearchParams (el URL no configura nada)', () => {
    expect(hits(/location\.(search|hash)|URLSearchParams/)).toEqual([])
  })
  it('createLicenseRegistryClient solo se importa desde contract/, data/useRegistry, config/probes, purchase/port, publish/port y data/txHash', () => {
    const allowed = new Set(['contract/index.ts', 'data/useRegistry.ts', 'config/probes.ts', 'purchase/port.ts', 'publish/port.ts', 'data/txHash.ts'])
    expect(hits(/createLicenseRegistryClient/).filter((r) => !allowed.has(r))).toEqual([])
  })
  it('new rpc.Server solo con config validada (probes y puerto de compra)', () => {
    expect(hits(/new\s+(rpc\.)?Server\(/, (r) => r.startsWith('contract/src/'))).toEqual(['config/probes.ts', 'data/txHash.ts', 'publish/port.ts', 'purchase/port.ts'])
  })
  it('sin claves secretas ni firmantes locales', () => {
    expect(hits(/Keypair\.fromSecret|basicNodeSigner|fromSecret\(/, (r) => r.startsWith('contract/src/'))).toEqual([])
  })
  it('URLs externas solo se construyen en lib/explorerUrl', () => {
    const ext = hits(/https?:\/\/(?!soroban-testnet\.stellar\.org)/, (r) => r.startsWith('contract/src/'))
    expect(ext.filter((r) => r !== 'lib/explorerUrl.ts')).toEqual([])
  })
  it('el wallets kit (y WalletConnect/Reown/Coinbase) no aparecen en el codigo (R-DEP1)', () => {
    expect(hits(/stellar-wallets-kit|walletconnect|reown|coinbase|creit/i)).toEqual([])
  })
  it('@stellar/freighter-api solo se importa en wallet/adapter.ts (adaptador unico, C8)', () => {
    expect(hits(/['"]@stellar\/freighter-api['"]/)).toEqual(['wallet/adapter.ts'])
  })
  it('los seams de test solo se referencian desde wallet/ y purchase/port.ts, protegidos por E2E', () => {
    expect(hits(/__HM_TEST_(WALLET|RPC)__/).sort()).toEqual(['wallet/testSeam.ts'])
    expect(hits(/testRpc\(|testWallet\(/).sort()).toEqual(['data/txHash.ts', 'publish/port.ts', 'purchase/port.ts', 'wallet/adapter.ts', 'wallet/testSeam.ts'])
  })
  it('sin secretos: ni seeds ni claves en src', () => {
    expect(hits(/fromSecret|basicNodeSigner|secretKey|seed phrase/i, (r) => r.startsWith('contract/src/'))).toEqual([])
  })
})
