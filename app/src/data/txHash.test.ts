// MOCK: stores y servidores RPC simulados. Verifican la regla "nunca mostrar un hash no verificado".
import { Contract, nativeToScVal } from '@stellar/stellar-sdk'
import { describe, expect, it } from 'vitest'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { saveConfirmedHash, loadConfirmedHash, type KeyValueStore } from '../purchase/pending'
import { BUYER, mockLicense } from '../test/fixtures'
import { findPurchaseEventRpc, resolveLicenseHash, type HashDeps } from './txHash'

const H = 'a'.repeat(64)
function memStore(): KeyValueStore {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
}
const license = mockLicense({ id: 1n, ledger: 5950795 })
const deps = (over: Partial<HashDeps> = {}): HashDeps => ({
  store: null,
  getTransaction: async () => ({ status: 'NOT_FOUND' }),
  findPurchaseEvent: async () => ({ kind: 'out-of-retention' }),
  ...over,
})
const throwing = async (): Promise<never> => {
  throw new Error('net')
}

describe('pending: hash confirmado', () => {
  it('guarda y recupera por licencia; rechaza formato invalido', () => {
    const s = memStore()
    saveConfirmedHash(s, { hash: H, licenseId: '1', buyer: BUYER })
    expect(loadConfirmedHash(s, 1n)?.hash).toBe(H)
    expect(loadConfirmedHash(s, 2n)).toBeNull()
    s.setItem('hm:confirmed:3', JSON.stringify({ hash: 'zz', licenseId: '3', buyer: BUYER }))
    expect(loadConfirmedHash(s, 3n)).toBeNull()
  })
})

describe('resolveLicenseHash', () => {
  it('(a) hash local verificado: SUCCESS y mismo ledger', async () => {
    const store = memStore()
    saveConfirmedHash(store, { hash: H, licenseId: '1', buyer: BUYER })
    const r = await resolveLicenseHash(license, deps({ store, getTransaction: async () => ({ status: 'SUCCESS', ledger: 5950795 }) }))
    expect(r).toEqual({ status: 'verified', hash: H, source: 'local' })
  })
  it('(a) hash local con ledger distinto NO se muestra (cae a eventos)', async () => {
    const store = memStore()
    saveConfirmedHash(store, { hash: H, licenseId: '1', buyer: BUYER })
    const r = await resolveLicenseHash(license, deps({ store, getTransaction: async () => ({ status: 'SUCCESS', ledger: 1 }) }))
    expect(r).toEqual({ status: 'unavailable', reason: 'out-of-retention' })
  })
  it('(a) hash local con getTransaction NOT_FOUND o FAILED no se muestra', async () => {
    const store = memStore()
    saveConfirmedHash(store, { hash: H, licenseId: '1', buyer: BUYER })
    for (const status of ['NOT_FOUND', 'FAILED'] as const) {
      const r = await resolveLicenseHash(license, deps({ store, getTransaction: async () => ({ status, ledger: 5950795 }) }))
      expect(r.status).toBe('unavailable')
    }
  })
  it('(a) hash local de otro comprador no se usa', async () => {
    const store = memStore()
    saveConfirmedHash(store, { hash: H, licenseId: '1', buyer: 'GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM' })
    const r = await resolveLicenseHash(license, deps({ store, getTransaction: async () => ({ status: 'SUCCESS', ledger: 5950795 }) }))
    expect(r.status).toBe('unavailable')
  })
  it('(a) getTransaction lanza => cae a eventos, sin hash no verificado', async () => {
    const store = memStore()
    saveConfirmedHash(store, { hash: H, licenseId: '1', buyer: BUYER })
    const r = await resolveLicenseHash(license, deps({ store, getTransaction: throwing }))
    expect(r.status).toBe('unavailable')
  })
  it('(b) evento encontrado', async () => {
    const r = await resolveLicenseHash(license, deps({ findPurchaseEvent: async () => ({ kind: 'found', hash: H }) }))
    expect(r).toMatchObject({ status: 'verified', hash: H, source: 'event' })
  })
  it('(b) fuera de retencion / sin evento / error de red', async () => {
    expect(await resolveLicenseHash(license, deps())).toEqual({ status: 'unavailable', reason: 'out-of-retention' })
    expect(await resolveLicenseHash(license, deps({ findPurchaseEvent: async () => ({ kind: 'none' }) }))).toEqual({ status: 'unavailable', reason: 'not-found' })
    expect(await resolveLicenseHash(license, deps({ findPurchaseEvent: throwing }))).toEqual({ status: 'unavailable', reason: 'error' })
  })
  it('deps mock propaga mock=true', async () => {
    const r = await resolveLicenseHash(license, deps({ mock: true, findPurchaseEvent: async () => ({ kind: 'found', hash: H }) }))
    expect(r).toMatchObject({ status: 'verified', mock: true })
  })
})

describe('findPurchaseEventRpc (servidor MOCK)', () => {
  const value = (id: bigint) => nativeToScVal({ license_id: id }, { type: { license_id: ['symbol', 'u64'] } })
  const ev = (over: { ledger?: number; id?: bigint; contract?: string; txHash?: string } = {}) => ({
    ledger: over.ledger ?? 5950795,
    txHash: over.txHash ?? H,
    contractId: new Contract(over.contract ?? DEPLOYED_CONTRACT_ID),
    topic: [],
    value: value(over.id ?? 1n),
  })
  const server = (events: unknown[], oldest = 1, getEventsThrows?: string) =>
    ({
      getHealth: async () => ({ oldestLedger: oldest, latestLedger: 9999999, ledgerRetentionWindow: 120960, status: 'healthy' }),
      getEvents: async () => {
        if (getEventsThrows) throw new Error(getEventsThrows)
        return { events, oldestLedger: oldest, latestLedger: 9999999 }
      },
    }) as never

  it('encuentra el evento con license_id coincidente en el ledger exacto', async () => {
    expect(await findPurchaseEventRpc(server([ev()]), DEPLOYED_CONTRACT_ID, [], license)).toEqual({ kind: 'found', hash: H })
  })
  it('ignora eventos de otra licencia, otro ledger o hash invalido', async () => {
    const events = [ev({ id: 2n }), ev({ ledger: 1 }), ev({ txHash: 'xyz' })]
    expect(await findPurchaseEventRpc(server(events), DEPLOYED_CONTRACT_ID, [], license)).toEqual({ kind: 'none' })
  })
  it('ignora eventos de otro contrato', async () => {
    const other = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'
    expect(await findPurchaseEventRpc(server([ev({ contract: other })]), DEPLOYED_CONTRACT_ID, [], license)).toEqual({ kind: 'none' })
  })
  it('ledger anterior al oldestLedger => fuera de retencion', async () => {
    expect(await findPurchaseEventRpc(server([ev()], 9_000_000), DEPLOYED_CONTRACT_ID, [], license)).toEqual({ kind: 'out-of-retention' })
  })
  it('error de rango de getEvents => fuera de retencion; otro error se propaga', async () => {
    expect(await findPurchaseEventRpc(server([], 1, 'startLedger must be within the ledger range'), DEPLOYED_CONTRACT_ID, [], license)).toEqual({ kind: 'out-of-retention' })
    await expect(findPurchaseEventRpc(server([], 1, 'socket hang up'), DEPLOYED_CONTRACT_ID, [], license)).rejects.toThrow('socket hang up')
  })
})
