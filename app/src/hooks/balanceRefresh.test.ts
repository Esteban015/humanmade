// BUG-UI-01: refresco del saldo tras tx confirmada. Todo con puertos MOCK (no son transacciones reales).
import { describe, expect, it, vi } from 'vitest'
import type { License, Listing, Work } from '../contract'
import { runPurchase, type PurchaseState } from '../purchase/flow'
import { AccountMissingError, SignFailure, type PurchasePort, type SimOutcome, type WalletSign } from '../purchase/port'
import { runStep, type StepState } from '../publish/flow'
import type { PublishPort, StepArgs } from '../publish/port'
import { CREATOR, hexToBytes } from '../test/fixtures'
import { BALANCE_RETRY_MS, isSameAccount, loadBalance, refreshOnConfirmed, type BalanceState } from './balanceRefresh'

const BUYER = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'
const OTHER = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7'
const HASH = 'ab'.repeat(32)
const sleepNow = async () => {}

const okSim = (): SimOutcome => ({
  ok: true,
  fee: 1n,
  prepared: {
    sign: async (ws: WalletSign) => {
      const r = await ws('XDR')
      if (!r.ok) throw new SignFailure(r)
      return { hash: HASH, maxTime: 2_000_000_000 }
    },
  },
})

function purchasePort(over: Partial<PurchasePort> = {}): PurchasePort {
  let id: bigint | null = null
  return {
    balance: async () => 1_000_000_000n,
    findLicense: async () => id,
    getLicense: async () => ({ id: 3n }) as unknown as License,
    simulatePurchase: async () => okSim(),
    send: async () => ({ status: 'PENDING' as const }),
    getTransaction: async () => {
      id = 3n
      return { status: 'SUCCESS' as const }
    },
    ...over,
  }
}
const ARGS = { buyer: BUYER, workId: 2n, version: 1, price: 100_000_000n, termsHash: new Uint8Array(32), aiTrainingAllowed: false }
const store = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
const pDeps = (port: PurchasePort, over: Record<string, unknown> = {}) => ({
  port,
  store,
  sign: async (xdr: string) => ({ ok: true as const, signedTxXdr: xdr, signerAddress: BUYER }),
  isCurrent: () => true,
  sleep: sleepNow,
  pollIntervalMs: 0,
  pollTimeoutMs: 50,
  ...over,
})

describe('refreshOnConfirmed: cuando se pide refrescar el saldo', () => {
  it('compra confirmada (SUCCESS + licencia leida): refresca exactamente una vez', async () => {
    const refresh = vi.fn()
    const seen: PurchaseState[] = []
    await runPurchase(ARGS, pDeps(purchasePort()), refreshOnConfirmed((s) => void seen.push(s), refresh))
    expect(seen.at(-1)?.s).toBe('confirmed')
    expect(refresh).toHaveBeenCalledTimes(1)
  })
  it('compra: saldo insuficiente, rechazo de envio y tx FAILED no refrescan', async () => {
    const cases: Partial<PurchasePort>[] = [
      { balance: async () => 0n },
      { send: async () => ({ status: 'ERROR' as const, code: 'txBadSeq' }) },
      { getTransaction: async () => ({ status: 'FAILED' as const }) },
    ]
    for (const c of cases) {
      const refresh = vi.fn()
      const seen: PurchaseState[] = []
      await runPurchase(ARGS, pDeps(purchasePort(c)), refreshOnConfirmed((s) => void seen.push(s), refresh))
      expect(seen.at(-1)?.s).toBe('failed')
      expect(refresh).not.toHaveBeenCalled()
    }
  })
  it('compra: cancelacion del usuario y estado desconocido no refrescan', async () => {
    const refresh = vi.fn()
    const seen: PurchaseState[] = []
    await runPurchase(
      ARGS,
      pDeps(purchasePort(), { sign: async () => ({ ok: false as const, kind: 'cancelled' as const, message: 'no' }) }),
      refreshOnConfirmed((s) => void seen.push(s), refresh),
    )
    expect(seen.at(-1)).toEqual({ s: 'cancelled', reason: 'user' })
    const seen2: PurchaseState[] = []
    await runPurchase(ARGS, pDeps(purchasePort({ getTransaction: async () => ({ status: 'NOT_FOUND' as const }) })), refreshOnConfirmed((s) => void seen2.push(s), refresh))
    expect(seen2.at(-1)?.s).toBe('unknown')
    expect(refresh).not.toHaveBeenCalled()
  })

  const work = (over: Partial<Work> = {}) => ({ id: 7n, owner: CREATOR, current_version: 1, consent_declared_at: 5n, ...over }) as unknown as Work
  function pubPort(o: { work?: Work | null; listing?: Listing | null } = {}): PublishPort {
    return {
      getWork: async () => (o.work === undefined ? work() : o.work),
      getListing: async () => o.listing ?? null,
      findOwnWorkByHash: async () => 7n,
      simulate: async () => okSim(),
      send: async () => ({ status: 'PENDING' as const }),
      getTransaction: async () => ({ status: 'SUCCESS' as const }),
    }
  }
  const sDeps = (port: PublishPort) => ({
    port,
    sign: async (xdr: string) => ({ ok: true as const, signedTxXdr: xdr, signerAddress: CREATOR }),
    isCurrent: () => true,
    sleep: sleepNow,
    pollIntervalMs: 0,
  })
  const REGISTER: StepArgs = { kind: 'register', owner: CREATOR, contentHash: hexToBytes('11'.repeat(32)), title: 't', description: '' }
  const CONSENT: StepArgs = { kind: 'consent', owner: CREATOR, workId: 7n, ai: false }
  const PUBLISH: StepArgs = { kind: 'publish', owner: CREATOR, workId: 7n, expectedVersion: 1, termsHash: hexToBytes('cd'.repeat(32)), price: 100_000_000n }
  const listing = { work: work(), terms: { version: 1, terms_hash: hexToBytes('cd'.repeat(32)) } } as unknown as Listing

  it('publicacion: register_work, declare_consent y publish_terms confirmados refrescan una vez cada uno', async () => {
    const cases: [StepArgs, PublishPort][] = [
      [REGISTER, pubPort()],
      [CONSENT, pubPort()],
      [PUBLISH, pubPort({ listing })],
    ]
    for (const [args, port] of cases) {
      const refresh = vi.fn()
      const seen: StepState[] = []
      await runStep(args, sDeps(port), refreshOnConfirmed((s) => void seen.push(s), refresh))
      expect(seen.at(-1)?.s, args.kind).toBe('confirmed')
      expect(refresh, args.kind).toHaveBeenCalledTimes(1)
    }
  })
  it('publicacion: cancelacion, fallo de wallet y lectura que no confirma no refrescan', async () => {
    const refresh = vi.fn()
    const emit = refreshOnConfirmed<StepState>(() => {}, refresh)
    await runStep(REGISTER, { ...sDeps(pubPort()), sign: async () => ({ ok: false, kind: 'cancelled', message: 'no' }) }, emit)
    await runStep(REGISTER, { ...sDeps(pubPort()), sign: async () => ({ ok: false, kind: 'wallet_error', message: 'x' }) }, emit)
    await runStep(CONSENT, { ...sDeps(pubPort({ work: work({ consent_declared_at: null }) })), pollTimeoutMs: 0 }, emit)
    expect(refresh).not.toHaveBeenCalled()
  })
})

describe('isSameAccount', () => {
  it('ignora el refresco si la cuenta conectada cambio mientras se confirmaba', () => {
    expect(isSameAccount(BUYER, BUYER)).toBe(true)
    expect(isSameAccount(BUYER, OTHER)).toBe(false)
    expect(isSameAccount(BUYER, null)).toBe(false)
    expect(isSameAccount(undefined, OTHER)).toBe(true)
  })
})

describe('loadBalance: relectura del saldo', () => {
  const collect = () => {
    const out: BalanceState[] = []
    return { out, publish: (s: BalanceState) => void out.push(s) }
  }
  it('vuelve a pedir el saldo y publica el nuevo valor', async () => {
    const read = vi.fn(async (_a: string) => 9_000n)
    const c = collect()
    await loadBalance(read, BUYER, { previous: 10_000n, isCurrent: () => true, sleep: sleepNow, ...c })
    expect(read).toHaveBeenCalledWith(BUYER)
    expect(c.out).toEqual([{ kind: 'ok', value: 9_000n }])
  })
  it('si el RPC aun devuelve el saldo anterior: UN solo reintento acotado', async () => {
    const reads = [10_000n, 7_000n]
    const read = vi.fn(async (_a: string) => reads.shift() ?? 1n)
    const sleep = vi.fn(async (_ms: number) => {})
    const c = collect()
    await loadBalance(read, BUYER, { previous: 10_000n, isCurrent: () => true, sleep, ...c })
    expect(read).toHaveBeenCalledTimes(2)
    expect(sleep).toHaveBeenCalledWith(BALANCE_RETRY_MS)
    expect(c.out.at(-1)).toEqual({ kind: 'ok', value: 7_000n })
  })
  it('nunca mas de 2 lecturas aunque el saldo no cambie (sin polling)', async () => {
    const read = vi.fn(async (_a: string) => 10_000n)
    await loadBalance(read, BUYER, { previous: 10_000n, isCurrent: () => true, sleep: sleepNow, publish: () => {} })
    expect(read).toHaveBeenCalledTimes(2)
  })
  it('carga inicial (sin saldo previo): una sola lectura, sin reintento', async () => {
    const read = vi.fn(async (_a: string) => 10_000n)
    await loadBalance(read, BUYER, { isCurrent: () => true, sleep: sleepNow, publish: () => {} })
    expect(read).toHaveBeenCalledTimes(1)
  })
  it('race: si la cuenta cambia durante la lectura, se descarta la respuesta (no hay saldo cruzado)', async () => {
    let current = true
    let release: (v: bigint) => void = () => {}
    const read = () => new Promise<bigint>((r) => { release = r })
    const c = collect()
    const p = loadBalance(read, BUYER, { previous: 1n, isCurrent: () => current, sleep: sleepNow, ...c })
    current = false // cambio de cuenta/epoch: el efecto se limpio
    release(5_000n)
    await p
    expect(c.out).toEqual([])
  })
  it('race en el reintento: tampoco publica si dejo de ser vigente durante la espera', async () => {
    let current = true
    const read = vi.fn(async (_a: string) => 10_000n)
    const c = collect()
    await loadBalance(read, BUYER, {
      previous: 10_000n,
      isCurrent: () => current,
      sleep: async () => {
        current = false
      },
      ...c,
    })
    expect(read).toHaveBeenCalledTimes(1)
    expect(c.out).toHaveLength(1)
  })
  it('cuenta inexistente => noAccount; error => unknown (no se inventa saldo)', async () => {
    const a = collect()
    await loadBalance(async () => { throw new AccountMissingError() }, BUYER, { isCurrent: () => true, ...a })
    expect(a.out).toEqual([{ kind: 'noAccount' }])
    const b = collect()
    await loadBalance(async () => { throw new Error('rpc') }, BUYER, { isCurrent: () => true, ...b })
    expect(b.out).toEqual([{ kind: 'unknown' }])
  })
})
