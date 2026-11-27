// Flujo de compra con PUERTO MOCK (sin red, sin wallet real; nada de esto es una transaccion real).
import { describe, expect, it, vi } from 'vitest'
import type { License } from '../contract'
import { resumePurchase, runPurchase, type FlowDeps, type PurchaseState } from './flow'
import { loadPending, savePending, type KeyValueStore } from './pending'
import { t } from '../i18n'
import { AccountMissingError, SignFailure, type PurchaseArgs, type PurchasePort, type SimOutcome, type TxStatus, type WalletSign } from './port'

const BUYER = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'
const HASH = 'ab'.repeat(32)
const ARGS: PurchaseArgs = { buyer: BUYER, workId: 2n, version: 1, price: 100_000_000n, termsHash: new Uint8Array(32), aiTrainingAllowed: false }
const LICENSE = { id: 3n, terms_version: 1, price_paid: 100_000_000n } as unknown as License

function memStore(): KeyValueStore & { m: Map<string, string> } {
  const m = new Map<string, string>()
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
}

function mockPort(over: Partial<PurchasePort> & { sim?: SimOutcome; tx?: TxStatus[]; license?: bigint | null } = {}) {
  const txSeq = [...(over.tx ?? [{ status: 'SUCCESS' } as TxStatus])]
  let licenseId: bigint | null = over.license ?? null
  const port: PurchasePort = {
    balance: async () => 1_000_000_000n,
    findLicense: vi.fn(async () => licenseId),
    getLicense: async () => LICENSE,
    simulatePurchase: vi.fn(
      async (): Promise<SimOutcome> =>
        over.sim ?? {
          ok: true,
          fee: 2_653_836n,
          prepared: { sign: vi.fn(async (ws: WalletSign) => { const r = await ws('XDR'); if (!r.ok) throw new SignFailure(r); return { hash: HASH, maxTime: 2_000_000_000 } }) },
        },
    ),
    send: vi.fn(async () => ({ status: 'PENDING' as const })),
    getTransaction: vi.fn(async () => {
      const s = txSeq.length > 1 ? txSeq.shift()! : txSeq[0]
      if (s.status === 'SUCCESS') licenseId = 3n
      return s
    }),
    ...over,
  }
  return port
}

function deps(port: PurchasePort, o: Partial<FlowDeps> = {}) {
  const store = memStore()
  const d: FlowDeps = {
    port,
    sign: async (xdr) => ({ ok: true, signedTxXdr: xdr, signerAddress: BUYER }),
    store,
    isCurrent: () => true,
    sleep: async () => {},
    pollIntervalMs: 0,
    pollTimeoutMs: 50,
    ...o,
  }
  return { d, store }
}
const run = async (fn: typeof runPurchase, port: PurchasePort, o: Partial<FlowDeps> = {}) => {
  const { d, store } = deps(port, o)
  const states: PurchaseState[] = []
  await fn(ARGS, d, (s) => states.push(s))
  return { states, last: states[states.length - 1], store, d }
}

describe('runPurchase: camino feliz', () => {
  it('simulating -> awaiting_signature -> submitting -> pending -> confirmed con hash y licencia', async () => {
    const port = mockPort()
    const { states, last, store } = await run(runPurchase, port)
    expect(states.map((s) => s.s)).toEqual(['simulating', 'awaiting_signature', 'submitting', 'pending', 'confirmed'])
    expect(last).toMatchObject({ s: 'confirmed', hash: HASH, licenseId: 3n })
    expect(loadPending(store, BUYER, 2n, 1)).toBeNull() // pendiente limpiado al confirmar
  })
  it('el hash se persiste ANTES de enviar', async () => {
    const store = memStore()
    let storedAtSend: string | null = null
    const port = mockPort({
      send: vi.fn(async () => {
        storedAtSend = loadPending(store, BUYER, 2n, 1)?.hash ?? null
        return { status: 'PENDING' as const }
      }),
    })
    const { d } = deps(port, { store })
    await runPurchase(ARGS, d, () => {})
    expect(storedAtSend).toBe(HASH)
  })
})

describe('runPurchase: saldo y simulacion', () => {
  it('saldo < precio + reserva => insufficient, NO simula ni firma', async () => {
    const port = mockPort({ balance: async () => 39_999_900n })
    const { last } = await run(runPurchase, port)
    expect(last).toMatchObject({ s: 'failed', kind: 'insufficient' })
    expect(port.simulatePurchase).not.toHaveBeenCalled()
  })
  it('saldo < precio + fee + reserva => insufficient, NO firma', async () => {
    const port = mockPort({ balance: async () => 100_000_000n + 20_000_000n + 2_653_835n })
    const { last } = await run(runPurchase, port)
    expect(last).toMatchObject({ s: 'failed', kind: 'insufficient' })
    expect(port.send).not.toHaveBeenCalled()
  })
  it('error del SAC en simulacion => Fondos insuficientes (no VersionMismatch)', async () => {
    const port = mockPort({ sim: { ok: false, reason: 'contract', cls: { kind: 'insufficient_funds' } } })
    const { last } = await run(runPurchase, port)
    expect(last).toMatchObject({ s: 'failed', kind: 'insufficient', msg: 'buy.fail.insufficientSac' })
  })
  it('error de HumanMade #11 => mensaje propio; indistinguible => generico', async () => {
    expect((await run(runPurchase, mockPort({ sim: { ok: false, reason: 'contract', cls: { kind: 'humanmade', code: 11 } } }))).last).toMatchObject({ kind: 'contract', msg: 'contract.err.11' })
    expect((await run(runPurchase, mockPort({ sim: { ok: false, reason: 'contract', cls: { kind: 'unknown' } } }))).last).toMatchObject({ msg: 'buy.fail.generic' })
  })
  it('cuenta inexistente y fallo de RPC tienen mensajes distintos', async () => {
    expect((await run(runPurchase, mockPort({ sim: { ok: false, reason: 'account_missing' } }))).last).toMatchObject({ kind: 'account_missing' })
    expect((await run(runPurchase, mockPort({ sim: { ok: false, reason: 'rpc' } }))).last).toMatchObject({ kind: 'sim_rpc' })
  })
})

describe('runPurchase: firma', () => {
  it('cancelacion del usuario => cancelled (no failed), no envia, no persiste', async () => {
    const port = mockPort()
    const { last, store } = await run(runPurchase, port, { sign: async () => ({ ok: false, kind: 'cancelled', message: 'x' }) })
    expect(last).toEqual({ s: 'cancelled', reason: 'user' })
    expect(port.send).not.toHaveBeenCalled()
    expect(loadPending(store, BUYER, 2n, 1)).toBeNull()
  })
  it('error de wallet => failed wallet_error con mensaje', async () => {
    const { last } = await run(runPurchase, mockPort(), { sign: async () => ({ ok: false, kind: 'wallet_error', message: 'locked' }) })
    expect(last).toMatchObject({ s: 'failed', kind: 'wallet_error', params: { message: 'locked' } })
  })
  it('firmante distinto => failed signer_mismatch, no envia', async () => {
    const port = mockPort()
    const { last } = await run(runPurchase, port, { sign: async () => ({ ok: false, kind: 'signer_mismatch', message: 'x' }) })
    expect(last).toMatchObject({ kind: 'signer_mismatch' })
    expect(port.send).not.toHaveBeenCalled()
  })
  it('cambio de cuenta durante la firma => cancelled(account) y NO se envia', async () => {
    let current = true
    const port = mockPort()
    const { last } = await run(runPurchase, port, {
      isCurrent: () => current,
      sign: async (xdr) => {
        current = false
        return { ok: true, signedTxXdr: xdr, signerAddress: BUYER }
      },
    })
    expect(last).toEqual({ s: 'cancelled', reason: 'account' })
    expect(port.send).not.toHaveBeenCalled()
  })
})

describe('runPurchase: envio y confirmacion', () => {
  it('envio rechazado (txBAD_SEQ) => failed send_rejected sin cobro y pendiente limpiado', async () => {
    const port = mockPort({ send: async () => ({ status: 'ERROR', code: 'txBadSeq' }) })
    const { last, store } = await run(runPurchase, port)
    expect(last).toMatchObject({ s: 'failed', kind: 'send_rejected', msg: 'buy.fail.sendStale', hash: HASH })
    expect(loadPending(store, BUYER, 2n, 1)).toBeNull()
  })
  it('tx incluida y FAILED => failed tx_failed (con hash)', async () => {
    const { last } = await run(runPurchase, mockPort({ tx: [{ status: 'NOT_FOUND' }, { status: 'FAILED' }] }))
    expect(last).toMatchObject({ s: 'failed', kind: 'tx_failed', hash: HASH })
  })
  it('NOT_FOUND hasta el timeout => unknown (no failed) y el pendiente SE CONSERVA', async () => {
    let t = 0
    const { last, store } = await run(runPurchase, mockPort({ tx: [{ status: 'NOT_FOUND' }] }), { now: () => (t += 20), pollTimeoutMs: 100 })
    expect(last).toEqual({ s: 'unknown', hash: HASH })
    expect(loadPending(store, BUYER, 2n, 1)?.hash).toBe(HASH)
  })
  it('send lanza (red) => unknown, nunca reintenta la compra', async () => {
    const port = mockPort({ send: vi.fn(async () => { throw new Error('net') }) })
    const { last } = await run(runPurchase, port)
    expect(last).toEqual({ s: 'unknown', hash: HASH })
    expect(port.simulatePurchase).toHaveBeenCalledTimes(1)
  })
  it('TRY_AGAIN_LATER reenvia el mismo XDR y luego confirma', async () => {
    const send = vi.fn().mockResolvedValueOnce({ status: 'TRY_AGAIN_LATER' }).mockResolvedValue({ status: 'PENDING' })
    const { last } = await run(runPurchase, mockPort({ send }))
    expect(send).toHaveBeenCalledTimes(2)
    expect(last).toMatchObject({ s: 'confirmed' })
  })
  it('SUCCESS pero sin licencia legible => unknown, no confirmed', async () => {
    const port = mockPort({ tx: [{ status: 'SUCCESS' }], findLicense: async () => null })
    expect((await run(runPurchase, port)).last).toEqual({ s: 'unknown', hash: HASH })
  })
})

describe('resumePurchase (re-entrada)', () => {
  it('licencia existente => confirmed ("Ya tienes esta licencia") sin hash, sin comprar', async () => {
    const port = mockPort({ license: 3n })
    const { last } = await run(resumePurchase, port)
    expect(last).toMatchObject({ s: 'confirmed', licenseId: 3n, hash: null })
    expect(port.simulatePurchase).not.toHaveBeenCalled()
  })
  it('sin pendiente ni licencia => ready', async () => {
    expect((await run(resumePurchase, mockPort())).last).toEqual({ s: 'ready' })
  })
  it('pendiente: consulta find_license PRIMERO y luego getTransaction', async () => {
    const order: string[] = []
    const port = mockPort({
      findLicense: vi.fn(async () => { order.push('find'); return null }),
      getTransaction: vi.fn(async () => { order.push('tx'); return { status: 'FAILED' } as TxStatus }),
    })
    const store = memStore()
    savePending(store, { hash: HASH, workId: '2', version: 1, buyer: BUYER, ts: 1 })
    const { d } = deps(port, { store })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, d, (s) => states.push(s))
    expect(order.slice(0, 2)).toEqual(['find', 'tx'])
    expect(states.at(-1)).toMatchObject({ s: 'failed', kind: 'tx_failed', hash: HASH })
    expect(port.simulatePurchase).not.toHaveBeenCalled()
  })
  it('pendiente NOT_FOUND y no vencido => sigue pendiente/unknown, jamas nueva compra', async () => {
    const port = mockPort({ tx: [{ status: 'NOT_FOUND', latestLedgerCloseTime: 100 }] })
    const store = memStore()
    savePending(store, { hash: HASH, workId: '2', version: 1, buyer: BUYER, ts: 1, maxTime: 1000 })
    let t = 0
    const { d } = deps(port, { store, now: () => (t += 30), pollTimeoutMs: 90 })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, d, (s) => states.push(s))
    expect(states.at(-1)).toEqual({ s: 'unknown', hash: HASH })
    expect(port.simulatePurchase).not.toHaveBeenCalled()
    expect(loadPending(store, BUYER, 2n, 1)).not.toBeNull()
  })
  it('pendiente vencido (maxTime superado) y NOT_FOUND => ready (se permite una tx nueva)', async () => {
    const port = mockPort({ tx: [{ status: 'NOT_FOUND', latestLedgerCloseTime: 5000 }] })
    const store = memStore()
    savePending(store, { hash: HASH, workId: '2', version: 1, buyer: BUYER, ts: 1, maxTime: 1000 })
    const { d } = deps(port, { store })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, d, (s) => states.push(s))
    expect(states.at(-1)).toEqual({ s: 'ready' })
    expect(loadPending(store, BUYER, 2n, 1)).toBeNull()
  })
  it('RPC caido con pendiente => unknown (Consultar estado), no ready', async () => {
    const store = memStore()
    savePending(store, { hash: HASH, workId: '2', version: 1, buyer: BUYER, ts: 1 })
    const port = mockPort({ findLicense: async () => { throw new Error('down') } })
    const { d } = deps(port, { store })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, d, (s) => states.push(s))
    expect(states.at(-1)).toEqual({ s: 'unknown', hash: HASH })
  })
})

describe('DEF-BAL-1: cuenta inexistente', () => {
  it('balance lanza AccountMissingError => failed account_missing con la guia de Friendbot', async () => {
    const port = mockPort({ balance: async () => { throw new AccountMissingError() } })
    const { last } = await run(runPurchase, port)
    expect(last).toMatchObject({ s: 'failed', kind: 'account_missing', msg: 'buy.fail.noAccount' })
    expect(t('buy.fail.noAccount')).toContain('Friendbot')
    expect(port.simulatePurchase).not.toHaveBeenCalled()
  })
  it('otro error de saldo sigue siendo sim_rpc', async () => {
    const port = mockPort({ balance: async () => { throw new Error('boom') } })
    expect((await run(runPurchase, port)).last).toMatchObject({ kind: 'sim_rpc' })
  })
})

describe('I3-SEC-03: recibo al reanudar solo muestra hash verificado', () => {
  const LIC = { id: 3n, terms_version: 1, price_paid: 100_000_000n, ledger: 77 } as unknown as License
  const withPending = (port: PurchasePort) => {
    const store = memStore()
    savePending(store, { hash: HASH, workId: '2', version: 1, buyer: BUYER, ts: 1 })
    return deps(port, { store }).d
  }
  it('licencia existente + getTransaction SUCCESS del mismo ledger => hash con enlace', async () => {
    const port = mockPort({ license: 3n, getLicense: async () => LIC, getTransaction: async () => ({ status: 'SUCCESS', ledger: 77 }) })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, withPending(port), (st) => states.push(st))
    expect(states.at(-1)).toMatchObject({ s: 'confirmed', hash: HASH })
  })
  it('ledger distinto => sin enlace; hash local marcado como sin verificar', async () => {
    const port = mockPort({ license: 3n, getLicense: async () => LIC, getTransaction: async () => ({ status: 'SUCCESS', ledger: 78 }) })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, withPending(port), (st) => states.push(st))
    expect(states.at(-1)).toMatchObject({ s: 'confirmed', hash: null, unverifiedHash: HASH })
  })
  it('getTransaction NOT_FOUND o con error => sin enlace', async () => {
    for (const gt of [async () => ({ status: 'NOT_FOUND' as const }), async () => { throw new Error('down') }]) {
      const port = mockPort({ license: 3n, getLicense: async () => LIC, getTransaction: gt })
      const states: PurchaseState[] = []
      await resumePurchase(ARGS, withPending(port), (st) => states.push(st))
      expect(states.at(-1)).toMatchObject({ s: 'confirmed', hash: null, unverifiedHash: HASH })
    }
  })
  it('licencia no legible (recibo parcial) => no se puede verificar => sin enlace', async () => {
    const port = mockPort({ license: 3n, getLicense: async () => { throw new Error('x') }, getTransaction: async () => ({ status: 'SUCCESS', ledger: 77 }) })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, withPending(port), (st) => states.push(st))
    expect(states.at(-1)).toMatchObject({ s: 'confirmed', hash: null, unverifiedHash: HASH })
  })
  it('un hash local mal formado nunca se enlaza', async () => {
    const port = mockPort({ license: 3n, getLicense: async () => LIC, getTransaction: async () => ({ status: 'SUCCESS', ledger: 77 }) })
    const store = memStore()
    savePending(store, { hash: 'ZZ', workId: '2', version: 1, buyer: BUYER, ts: 1 })
    const states: PurchaseState[] = []
    await resumePurchase(ARGS, deps(port, { store }).d, (st) => states.push(st))
    expect(states.at(-1)).toMatchObject({ hash: null })
  })
})

describe('pending store', () => {
  it('ignora registros corruptos o de otra compra', () => {
    const store = memStore()
    store.setItem('hm:pending:' + BUYER + ':2:1', '{not json')
    expect(loadPending(store, BUYER, 2n, 1)).toBeNull()
    store.setItem('hm:pending:' + BUYER + ':2:1', JSON.stringify({ hash: 'zz', workId: '2', version: 1, buyer: BUYER, ts: 1 }))
    expect(loadPending(store, BUYER, 2n, 1)).toBeNull()
  })
  it('sin almacenamiento no falla', () => {
    expect(() => savePending(null, { hash: HASH, workId: '2', version: 1, buyer: BUYER, ts: 1 })).not.toThrow()
    expect(loadPending(null, BUYER, 2n, 1)).toBeNull()
  })
})
