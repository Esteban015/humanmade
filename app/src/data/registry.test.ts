import { describe, expect, it } from 'vitest'
import { Error as ContractError } from '../contract'
import { groupListings } from './demoFixtures'
import { CONTRACT_ERROR_NAMES, PAGE_SIZE, contractErrorCode, loadListing, loadListingsPage, type ReadClient } from './registry'
import { mockListing } from '../test/fixtures'

/** MOCK de cliente: simula list_listings por ventanas de work id sobre un conjunto dado de ids con listing. */
function mockClient(listedIds: bigint[], total: bigint) {
  const calls: { start: bigint; limit: number }[] = []
  const client: ReadClient = {
    work_count: async () => ({ result: total }),
    list_listings: async ({ start, limit }) => {
      calls.push({ start, limit })
      const from = start < 1n ? 1n : start
      const items = listedIds
        .filter((id) => id >= from && id < from + BigInt(limit))
        .map((id) => mockListing({ id }))
      return { result: items }
    },
    get_listing: async ({ work_id }) => ({
      result: {
        isOk: () => work_id === 2n,
        unwrap: () => mockListing({ id: work_id }),
        unwrapErr: () => ({ message: 'WorkNotFound' }),
      },
    }),
  }
  return { client, calls }
}

describe('loadListingsPage (MOCK client)', () => {
  it('lee las obras 1 y 2 en una pagina y marca done', async () => {
    const { client, calls } = mockClient([1n, 2n], 2n)
    const p = await loadListingsPage(client)
    expect(p.items.map((l) => l.work.id)).toEqual([1n, 2n])
    expect(p.done).toBe(true)
    expect(calls).toEqual([{ start: 1n, limit: PAGE_SIZE }])
    expect(PAGE_SIZE).toBeLessThanOrEqual(20)
  })
  it('sin obras: vacio y done', async () => {
    const { client, calls } = mockClient([], 0n)
    const p = await loadListingsPage(client)
    expect(p).toMatchObject({ items: [], done: true })
    expect(calls).toHaveLength(0)
  })
  it('salta paginas vacias con huecos y no corta por pagina vacia', async () => {
    const { client, calls } = mockClient([45n], 50n)
    const p = await loadListingsPage(client)
    expect(p.items.map((l) => l.work.id)).toEqual([45n])
    expect(calls.map((c) => c.start)).toEqual([1n, 21n, 41n])
    expect(p.next).toBe(61n)
    expect(p.done).toBe(true)
  })
  it('pagina: con mas de 20 obras pide la siguiente ventana por work id', async () => {
    const ids = Array.from({ length: 30 }, (_, i) => BigInt(i + 1))
    const { client } = mockClient(ids, 30n)
    const p1 = await loadListingsPage(client)
    expect(p1.items).toHaveLength(20)
    expect(p1.done).toBe(false)
    const p2 = await loadListingsPage(client, p1.next)
    expect(p2.items).toHaveLength(10)
    expect(p2.done).toBe(true)
  })
  it('start 0 se trata como 1', async () => {
    const { client, calls } = mockClient([1n], 1n)
    await loadListingsPage(client, 0n)
    expect(calls[0].start).toBe(1n)
  })
})

describe('loadListing (MOCK client)', () => {
  it('ok', async () => {
    const { client } = mockClient([2n], 2n)
    expect((await loadListing(client, 2n)).status).toBe('ok')
  })
  it('error de contrato con codigo (WorkNotFound = 1)', async () => {
    const { client } = mockClient([2n], 2n)
    expect(await loadListing(client, 99n)).toEqual({ status: 'contract-error', code: 1, name: 'WorkNotFound' })
  })
  it('excepcion de red => error', async () => {
    const { client } = mockClient([], 0n)
    client.get_listing = async () => {
      throw new Error('network')
    }
    expect(await loadListing(client, 2n)).toEqual({ status: 'error' })
  })
})

describe('tabla de errores', () => {
  it('coincide con el enum del binding generado (1..17)', () => {
    for (const [code, name] of Object.entries(CONTRACT_ERROR_NAMES)) {
      expect((ContractError as Record<number, { message: string }>)[Number(code)].message).toBe(name)
      expect(contractErrorCode(name)).toBe(Number(code))
    }
    expect(Object.keys(CONTRACT_ERROR_NAMES)).toHaveLength(17)
  })
})

describe('groupListings', () => {
  it('obra 2 = demo, obra 1 = QA (nunca principal), resto = otras', () => {
    const g = groupListings([mockListing({ id: 1n }), mockListing({ id: 2n }), mockListing({ id: 7n })])
    expect(g.demo.map((l) => l.work.id)).toEqual([2n])
    expect(g.qa.map((l) => l.work.id)).toEqual([1n])
    expect(g.others.map((l) => l.work.id)).toEqual([7n])
  })
})
