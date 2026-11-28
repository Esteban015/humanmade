// BUG-UI-02: hash del recibo en la re-entrada ("Ya tienes esta licencia"). Puertos MOCK, sin red.
import { describe, expect, it, vi } from 'vitest'
import type { License } from '../contract'
import type { HashLookup } from '../data/txHash'
import { resumePurchase, type FlowDeps, type PurchaseState } from './flow'
import { savePending, type KeyValueStore } from './pending'
import type { PurchaseArgs, PurchasePort, TxStatus } from './port'

const BUYER = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'
const LOCAL = 'ab'.repeat(32)
const EV = 'cd'.repeat(32)
const ARGS: PurchaseArgs = { buyer: BUYER, workId: 2n, version: 1, price: 1n, termsHash: new Uint8Array(32), aiTrainingAllowed: false }
const LIC = { id: 3n, terms_version: 1, price_paid: 1n, ledger: 55 } as unknown as License

function memStore(): KeyValueStore {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
}

async function resume(opts: { pending?: boolean; tx?: TxStatus; resolve?: FlowDeps['resolveHash'] }): Promise<PurchaseState> {
  const store = memStore()
  if (opts.pending) savePending(store, { hash: LOCAL, workId: '2', version: 1, buyer: BUYER, ts: 1 })
  const port = {
    findLicense: async () => 3n,
    getLicense: async () => LIC,
    getTransaction: async () => opts.tx ?? ({ status: 'NOT_FOUND' } as TxStatus),
  } as unknown as PurchasePort
  const states: PurchaseState[] = []
  const d: FlowDeps = { port, sign: async () => ({ ok: false, kind: 'wallet_error', message: 'x' }), store, isCurrent: () => true, resolveHash: opts.resolve }
  await resumePurchase(ARGS, d, (s) => states.push(s))
  return states[states.length - 1]
}

const verifiedEvent = (): Promise<HashLookup> => Promise.resolve({ status: 'verified', hash: EV, source: 'event' })
const notFound = (): Promise<HashLookup> => Promise.resolve({ status: 'unavailable', reason: 'not-found' })

describe('resumePurchase: hash en la re-entrada', () => {
  it('sin pendiente local: recupera el hash verificado con resolveLicenseHash (evento en ledger)', async () => {
    const resolve = vi.fn(verifiedEvent)
    const last = await resume({ resolve })
    expect(resolve).toHaveBeenCalledWith(LIC)
    expect(last).toMatchObject({ s: 'confirmed', licenseId: 3n, hash: EV })
  })
  it('no verificable (fuera de retencion o error): hash null, nunca se fabrica uno', async () => {
    const out = await resume({ resolve: () => Promise.resolve({ status: 'unavailable', reason: 'out-of-retention' }) })
    expect(out).toMatchObject({ s: 'confirmed', hash: null })
    const thrown = await resume({ resolve: () => Promise.reject(new Error('rpc')) })
    expect(thrown).toMatchObject({ s: 'confirmed', hash: null })
    expect(thrown).not.toHaveProperty('unverifiedHash')
  })
  it('sin resolveHash inyectado: comportamiento previo (hash null)', async () => {
    expect(await resume({})).toMatchObject({ s: 'confirmed', hash: null })
  })
  it('hash local verificado por getTransaction (SUCCESS + mismo ledger): no consulta el evento', async () => {
    const resolve = vi.fn(notFound)
    const last = await resume({ pending: true, tx: { status: 'SUCCESS', ledger: 55 }, resolve })
    expect(last).toMatchObject({ s: 'confirmed', hash: LOCAL })
    expect(resolve).not.toHaveBeenCalled()
  })
  it('hash local sin verificar y evento no disponible: queda como no verificado, sin enlace', async () => {
    const last = await resume({ pending: true, resolve: notFound })
    expect(last).toMatchObject({ s: 'confirmed', hash: null, unverifiedHash: LOCAL })
  })
  it('hash local sin verificar pero el evento lo verifica: usa el del evento y descarta el no verificado', async () => {
    const last = await resume({ pending: true, resolve: verifiedEvent })
    expect(last).toMatchObject({ s: 'confirmed', hash: EV })
    expect(last).not.toHaveProperty('unverifiedHash')
  })
})
