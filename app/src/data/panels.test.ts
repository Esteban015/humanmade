// MOCK: clientes simulados. No hay lecturas de cadena aqui (las reales estan en realRead.test.ts, opt-in).
import { describe, expect, it } from 'vitest'
import type { License, TermsVersion, Work } from '../contract'
import { BUYER, CREATOR, mockLicense, mockListing } from '../test/fixtures'
import { fetchIds, loadBuyerPanel, loadCreatorPanel, loadLicenseView, MAX_ITEMS, MAX_PAGE, sumRevenue, type PanelClient } from './panels'

const ok = <T,>(v: T) => ({ isOk: () => true, unwrap: () => v, unwrapErr: () => ({ message: '' }) })
const err = (name: string) => ({
  isOk: () => false,
  unwrap: (): never => {
    throw new Error('x')
  },
  unwrapErr: () => ({ message: name }),
})

interface World {
  works: Work[]
  terms: TermsVersion[]
  licenses: License[]
}

function client(w: World, calls: string[] = []): PanelClient {
  const page = (all: bigint[], start: number, limit: number) => all.slice(start, start + Math.min(limit, MAX_PAGE))
  return {
    owner_work_count: async ({ owner }) => ({ result: w.works.filter((x) => x.owner === owner).length }),
    works_of_owner: async ({ owner, start, limit }) => {
      calls.push(`works_of_owner:${start}:${limit}`)
      return { result: page(w.works.filter((x) => x.owner === owner).map((x) => x.id), start, limit) }
    },
    get_work: async ({ work_id }) => {
      const x = w.works.find((y) => y.id === work_id)
      return { result: x ? ok(x) : err('WorkNotFound') }
    },
    get_terms: async ({ work_id, version }) => {
      const x = w.terms.find((y) => y.work_id === work_id && y.version === version)
      return { result: x ? ok(x) : err('VersionNotFound') }
    },
    work_license_count: async ({ work_id }) => ({ result: w.licenses.filter((l) => l.work_id === work_id).length }),
    licenses_of_work: async ({ work_id, start, limit }) => ({ result: page(w.licenses.filter((l) => l.work_id === work_id).map((l) => l.id), start, limit) }),
    buyer_license_count: async ({ buyer }) => ({ result: w.licenses.filter((l) => l.buyer === buyer).length }),
    licenses_of_buyer: async ({ buyer, start, limit }) => {
      calls.push(`licenses_of_buyer:${start}:${limit}`)
      return { result: page(w.licenses.filter((l) => l.buyer === buyer).map((l) => l.id), start, limit) }
    },
    get_license: async ({ license_id }) => {
      const x = w.licenses.find((l) => l.id === license_id)
      return { result: x ? ok(x) : err('LicenseNotFound') }
    },
  }
}

function world(nLicenses: number, price = 100000000n): World {
  const l1 = mockListing({ id: 1n, version: 2 })
  const l2 = mockListing({ id: 2n, version: 1 })
  return {
    works: [l1.work, l2.work],
    terms: [{ ...l1.terms, version: 1 }, l1.terms, l2.terms],
    licenses: Array.from({ length: nLicenses }, (_, i) => mockLicense({ id: BigInt(i + 1), workId: i % 2 === 0 ? 2n : 1n, price })),
  }
}

describe('sumRevenue / fetchIds', () => {
  it('suma en bigint sin perder precision (sobre 2^53)', () => {
    const big = 9_007_199_254_740_993n
    expect(sumRevenue([{ price_paid: big }, { price_paid: 1n }])).toBe(big + 1n)
    expect(sumRevenue([])).toBe(0n)
  })
  it('pagina por posicion avanzando start += items.length (paginas parciales)', async () => {
    const starts: number[] = []
    const all = Array.from({ length: 7 }, (_, i) => BigInt(i + 1))
    const r = await fetchIds(7, async (start) => {
      starts.push(start)
      return all.slice(start, start + 3) // el RPC devuelve menos de `limit`
    })
    expect(r.ids).toEqual(all)
    expect(starts).toEqual([0, 3, 6])
    expect(r.partial).toBe(false)
  })
  it('corta ante pagina vacia y respeta MAX_ITEMS (parcial)', async () => {
    expect((await fetchIds(5, async () => [])).ids).toEqual([])
    const r = await fetchIds(500, async (s, l) => Array.from({ length: l }, (_, i) => BigInt(s + i + 1)))
    expect(r.ids.length).toBe(MAX_ITEMS)
    expect(r.partial).toBe(true)
    expect(r.total).toBe(500)
  })
  it('limit nunca supera MAX_PAGE', async () => {
    const limits: number[] = []
    await fetchIds(60, async (s, l) => {
      limits.push(l)
      return Array.from({ length: l }, (_, i) => BigInt(s + i + 1))
    })
    expect(Math.max(...limits)).toBeLessThanOrEqual(MAX_PAGE)
  })
})

describe('loadBuyerPanel (MOCK)', () => {
  it('lee licencias con obra y terminos aceptados', async () => {
    const p = await loadBuyerPanel(client(world(1)), BUYER)
    expect(p.count).toBe(1)
    expect(p.entries[0].license.id).toBe(1n)
    expect(p.entries[0].work?.id).toBe(2n)
    expect(p.entries[0].terms?.version).toBe(1)
    expect(p.partial).toBe(false)
  })
  it('vacio: comprador sin licencias', async () => {
    const p = await loadBuyerPanel(client(world(1)), CREATOR)
    expect(p.entries).toEqual([])
    expect(p.count).toBe(0)
  })
  it('pagina cuando hay mas de 20 licencias', async () => {
    const calls: string[] = []
    const p = await loadBuyerPanel(client(world(45), calls), BUYER)
    expect(p.entries.length).toBe(45)
    expect(calls).toEqual(['licenses_of_buyer:0:20', 'licenses_of_buyer:20:20', 'licenses_of_buyer:40:20'])
  })
  it('una licencia ilegible no tumba el panel', async () => {
    const c = client(world(2))
    const orig = c.get_license
    c.get_license = async (a) => (a.license_id === 2n ? { result: err('LicenseNotFound') } : orig(a))
    const p = await loadBuyerPanel(c, BUYER)
    expect(p.entries.length).toBe(1)
    expect(p.unreadable).toEqual([{ id: 2n, name: 'LicenseNotFound' }])
  })
})

describe('loadCreatorPanel (MOCK)', () => {
  it('obras, versiones, licencias e ingresos = suma de price_paid (bigint)', async () => {
    const p = await loadCreatorPanel(client(world(2)), CREATOR)
    expect(p.workCount).toBe(2)
    expect(p.works.map((x) => x.work.id)).toEqual([1n, 2n])
    expect(p.works[0].versions.map((v) => v.version)).toEqual([1, 2]) // obra 1: current_version 2
    expect(p.works[0].licenseCount).toBe(1)
    expect(p.works[1].licenseCount).toBe(1)
    expect(p.revenue).toBe(200000000n)
    expect(p.licenseCount).toBe(2)
    expect(p.partial).toBe(false)
  })
  it('ingresos con precios > 2^53 no pierden precision', async () => {
    const p = await loadCreatorPanel(client(world(2, 9_007_199_254_740_993n)), CREATOR)
    expect(p.revenue).toBe(9_007_199_254_740_993n * 2n)
  })
  it('creador sin obras: estado vacio', async () => {
    const p = await loadCreatorPanel(client(world(2)), BUYER)
    expect(p.works).toEqual([])
    expect(p.revenue).toBe(0n)
  })
  it('lectura de licencia fallida => total marcado como parcial (minimo)', async () => {
    const c = client(world(2))
    const orig = c.get_license
    c.get_license = async (a) => (a.license_id === 1n ? { result: err('LicenseNotFound') } : orig(a))
    const p = await loadCreatorPanel(c, CREATOR)
    expect(p.partial).toBe(true)
    expect(p.revenue).toBe(100000000n)
  })
})

describe('loadLicenseView (MOCK)', () => {
  it('ok', async () => {
    const v = await loadLicenseView(client(world(1)), 1n)
    expect(v.status).toBe('ok')
    if (v.status === 'ok') expect(v.work?.id).toBe(2n)
  })
  it('no encontrada => contract-error codigo 2', async () => {
    const v = await loadLicenseView(client(world(1)), 99n)
    expect(v).toEqual({ status: 'contract-error', code: 2, name: 'LicenseNotFound' })
  })
})
