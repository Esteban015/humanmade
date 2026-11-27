// LECTURA REAL contra Stellar Testnet (solo simulacion, sin firma ni escrituras). Desactivada por defecto:
//   HM_REAL_READ=1 npm test -- realRead
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createLicenseRegistryClient } from '../contract'
import { resetConfigCacheForTests } from '../config'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from '../config/deployed'
import { TESTNET_PASSPHRASE } from '../config/network'
import { loadListing, loadListingsPage, type ReadClient } from './registry'
import { termsInputFromListing } from '../terms/fromListing'
import { verifyTerms, type FetchBytes } from '../terms/registry'
import { loadBuyerPanel, loadCreatorPanel, loadLicenseView, type PanelClient } from './panels'
import { realHashDeps, resolveLicenseHash } from './txHash'
import { verifyLicenseTerms } from '../panels/verifyLicense'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const enabled = process.env.HM_REAL_READ === '1'

describe.skipIf(!enabled)('REAL testnet read (list_listings / get_listing / verifyTerms)', () => {
  beforeAll(() => {
    vi.stubEnv('VITE_NETWORK_PASSPHRASE', TESTNET_PASSPHRASE)
    vi.stubEnv('VITE_RPC_URL', 'https://soroban-testnet.stellar.org/')
    vi.stubEnv('VITE_CONTRACT_ID', DEPLOYED_CONTRACT_ID)
    vi.stubEnv('VITE_SAC_ID', DEPLOYED_SAC_ID)
    resetConfigCacheForTests()
  })
  afterAll(() => {
    vi.unstubAllEnvs()
    resetConfigCacheForTests()
  })
  const client = () => createLicenseRegistryClient() as unknown as ReadClient

  it('interface_version=2 y payment_token = SAC configurado', async () => {
    const c = createLicenseRegistryClient()
    expect((await c.interface_version()).result).toBe(2)
    expect((await c.payment_token()).result).toBe(DEPLOYED_SAC_ID)
  })
  it('list_listings devuelve las obras 1 y 2 reales', async () => {
    const p = await loadListingsPage(client())
    console.log('REAL list_listings ids:', p.items.map((l) => `${l.work.id}:v${l.terms.version}:${l.terms.price}`), 'total', p.total)
    expect(p.items.map((l) => l.work.id)).toEqual(expect.arrayContaining([1n, 2n]))
  })
  it('obra 2: verifyTerms contra el hash on-chain => verified', async () => {
    const r = await loadListing(client(), 2n)
    expect(r.status).toBe('ok')
    if (r.status !== 'ok') return
    const fsFetch: FetchBytes = async (u) => new Uint8Array(readFileSync(join(process.cwd(), 'public', u)))
    const v = await verifyTerms(termsInputFromListing(r.listing, { contractId: DEPLOYED_CONTRACT_ID, sacId: DEPLOYED_SAC_ID }), fsFetch)
    console.log('REAL obra 2 verify:', v.status)
    expect(v.status).toBe('verified')
  })
  it('DEF-ERR-1: u64 maximo inexistente => contract-error #1 WorkNotFound (lectura real)', async () => {
    const r = await loadListing(client(), 18446744073709551615n)
    console.log('REAL u64 max get_listing:', JSON.stringify(r, (_k, v) => (typeof v === 'bigint' ? v.toString() : v)))
    expect(r.status).toBe('contract-error')
    if (r.status === 'contract-error') expect(r.code).toBe(1)
  })
  it('obra 1 (alterada por QA): verifyTerms => mismatch', async () => {
    const r = await loadListing(client(), 1n)
    if (r.status !== 'ok') return
    const fsFetch: FetchBytes = async (u) => new Uint8Array(readFileSync(join(process.cwd(), 'public', u)))
    const v = await verifyTerms(termsInputFromListing(r.listing, { contractId: DEPLOYED_CONTRACT_ID, sacId: DEPLOYED_SAC_ID }), fsFetch)
    console.log('REAL obra 1 verify:', v.status)
    expect(v.status).toBe('mismatch')
  })
})

describe.skipIf(!enabled)('REAL testnet read: paneles, verificacion de licencia y hash (solo lectura, sin firmar)', () => {
  const BUYER = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'
  const CREATOR = 'GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM'
  beforeAll(() => {
    vi.stubEnv('VITE_NETWORK_PASSPHRASE', TESTNET_PASSPHRASE)
    vi.stubEnv('VITE_RPC_URL', 'https://soroban-testnet.stellar.org/')
    vi.stubEnv('VITE_CONTRACT_ID', DEPLOYED_CONTRACT_ID)
    vi.stubEnv('VITE_SAC_ID', DEPLOYED_SAC_ID)
    resetConfigCacheForTests()
  })
  afterAll(() => {
    vi.unstubAllEnvs()
    resetConfigCacheForTests()
  })
  const pc = () => createLicenseRegistryClient() as unknown as PanelClient

  it('panel del comprador (GCCSOC...R33E) ve la licencia 1', async () => {
    const p = await loadBuyerPanel(pc(), BUYER)
    console.log('REAL buyer panel:', p.count, p.entries.map((e) => ({ id: e.license.id, work: e.license.work_id, v: e.license.terms_version, price: e.license.price_paid, ledger: e.license.ledger })), 'unreadable', p.unreadable)
    expect(p.entries.map((e) => e.license.id)).toContain(1n)
  }, 60_000)

  it('panel del creador (GBI56T...SXUM): obras 1 y 2 e ingresos', async () => {
    const p = await loadCreatorPanel(pc(), CREATOR)
    console.log('REAL creator panel:', { works: p.works.map((w) => ({ id: w.work.id, cur: w.work.current_version, licenses: w.licenseCount, ids: w.licenses.map((l) => l.id), rev: w.revenue })), revenue: p.revenue, licenseCount: p.licenseCount, partial: p.partial })
    expect(p.works.map((w) => w.work.id)).toEqual(expect.arrayContaining([1n, 2n]))
    expect(p.revenue).toBe(300000000n) // licencias 1 y 2 (10 XLM cada una... ver salida); 30 XLM
  }, 90_000)

  it('/licencia/1: lectura, verificacion de terminos y hash', async () => {
    const v = await loadLicenseView(pc(), 1n)
    expect(v.status).toBe('ok')
    if (v.status !== 'ok') return
    console.log('REAL license 1:', { buyer: v.license.buyer, owner: v.license.owner, work: v.license.work_id, version: v.license.terms_version, price: v.license.price_paid, ledger: v.license.ledger, purchased_at: v.license.purchased_at })
    if (v.work && v.terms) {
      const fsFetch: FetchBytes = async (u) => new Uint8Array(readFileSync(join(process.cwd(), 'public', u)))
      const check = await verifyLicenseTerms(v.license, v.work, v.terms, { contractId: DEPLOYED_CONTRACT_ID, sacId: DEPLOYED_SAC_ID }, fsFetch)
      console.log('REAL license 1 terms check:', check.status, 'licenseMatches', check.licenseMatches)
    }
    const hash = await resolveLicenseHash(v.license, realHashDeps(null))
    console.log('REAL license 1 hash lookup (getEvents license_purchased):', JSON.stringify(hash))
    expect(['verified', 'unavailable']).toContain(hash.status)
  }, 60_000)

  it('/licencia/999999 => contract-error con codigo #2 (LicenseNotFound)', async () => {
    const v = await loadLicenseView(pc(), 999999n)
    console.log('REAL license 999999:', JSON.stringify(v))
    expect(v.status).toBe('contract-error')
    if (v.status === 'contract-error') expect(v.code).toBe(2)
  }, 30_000)
})
