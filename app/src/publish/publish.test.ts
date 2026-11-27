// Publicacion: validacion, terminos, flujo por paso y progreso. Todo con PUERTOS MOCK: nada de esto es una
// transaccion real ni toca la red.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { Listing, Work } from '../contract'
import { parseXlmToStroops } from '../lib/xlm'
import { bytesToHex } from '../lib/hex'
import { SignFailure, type SimOutcome, type WalletSign } from '../purchase/port'
import { buildCanonicalTerms } from '../terms/canonical'
import type { FetchBytes } from '../terms/registry'
import { CFG, CREATOR, hexToBytes } from '../test/fixtures'
import { checkStep, deriveStep, runStep, type StepDeps, type StepState } from './flow'
import { hashFile } from './hashFile'
import type { PublishPort, StepArgs } from './port'
import { clearProgress, loadProgress, progressKey, saveProgress } from './progress'
import { PRODUCT_TEMPLATE, buildPublishTerms } from './terms'
import { utf8Bytes, validateWorkFields } from './validate'

const HASH = 'cd'.repeat(32)
const CONTENT = hexToBytes('11'.repeat(32))
const TERMS_FETCH: FetchBytes = async (url) => new Uint8Array(readFileSync(join(process.cwd(), 'public', 'terms', url.replace('/terms/', ''))))

describe('validacion en bytes UTF-8', () => {
  it('titulo: 100 bytes ok, 101 no; vacio no; multibyte cuenta bytes, no caracteres', () => {
    expect(validateWorkFields('a'.repeat(100), '').title).toBeUndefined()
    expect(validateWorkFields('a'.repeat(101), '').title).toBe('pub.err.titleTooLong')
    expect(validateWorkFields('   ', '').title).toBe('pub.err.titleEmpty')
    expect(validateWorkFields('é'.repeat(50), '').title).toBeUndefined() // 100 bytes
    expect(validateWorkFields('é'.repeat(51), '').title).toBe('pub.err.titleTooLong') // 102 bytes, 51 chars
    expect(utf8Bytes('😀')).toBe(4)
  })
  it('descripcion: 280 bytes ok, 281 no', () => {
    expect(validateWorkFields('t', 'a'.repeat(280)).description).toBeUndefined()
    expect(validateWorkFields('t', 'a'.repeat(281)).description).toBe('pub.err.descTooLong')
    expect(validateWorkFields('t', 'é'.repeat(141)).description).toBe('pub.err.descTooLong')
  })
})

describe('parseXlmToStroops (bigint, sin floats)', () => {
  it('convierte exacto', () => {
    expect(parseXlmToStroops('10')).toEqual({ ok: true, stroops: 100_000_000n })
    expect(parseXlmToStroops('0,5')).toEqual({ ok: true, stroops: 5_000_000n })
    expect(parseXlmToStroops('0.0000001')).toEqual({ ok: true, stroops: 1n })
    expect(parseXlmToStroops('3.99999')).toEqual({ ok: true, stroops: 39_999_900n })
    expect(parseXlmToStroops('1000000')).toEqual({ ok: true, stroops: 10_000_000_000_000n })
  })
  it('rechaza cero, exceso, formato y mas de 7 decimales', () => {
    expect(parseXlmToStroops('0')).toEqual({ ok: false, reason: 'zero' })
    expect(parseXlmToStroops('0.0000000')).toEqual({ ok: false, reason: 'zero' })
    expect(parseXlmToStroops('1000000.0000001')).toEqual({ ok: false, reason: 'max' })
    for (const bad of ['', ' ', '-1', '+1', '1e3', '1.', '.5', '0.00000001', 'abc', '1,2,3', '0x10', 'NaN']) {
      expect(parseXlmToStroops(bad)).toEqual({ ok: false, reason: 'format' })
    }
  })
})

describe('hashFile', () => {
  it('SHA-256 local (vector conocido de "abc")', async () => {
    expect(await hashFile(new Blob(['abc']))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})

describe('buildPublishTerms (plantilla hm-license-template-1)', () => {
  const base = {
    contractId: CFG.contractId,
    sacId: CFG.sacId,
    workId: 7n,
    owner: CREATOR,
    contentHashHex: '11'.repeat(32),
    currentVersion: 0,
    priceStroops: 100_000_000n,
    aiTrainingAllowed: true,
  }
  it('reproduce el JSON canonico y el hash; version = current + 1', async () => {
    const r = await buildPublishTerms(base, TERMS_FETCH)
    if (r.status !== 'ok') throw new Error(r.reason)
    expect(r.version).toBe(1)
    expect(r.templateSha256).toBe(PRODUCT_TEMPLATE.sha256)
    expect(r.json).toBe(
      buildCanonicalTerms({
        templateSha256: PRODUCT_TEMPLATE.sha256,
        contractId: CFG.contractId,
        workId: 7n,
        contentHash: '11'.repeat(32),
        owner: CREATOR,
        version: 1,
        priceStroops: 100_000_000n,
        paymentAsset: CFG.sacId,
        aiTrainingAllowed: true,
      }),
    )
    expect(JSON.parse(r.json).price_stroops).toBe('100000000')
    expect(bytesToHex(r.hashBytes)).toBe(r.hashHex)
    expect(r.templateText).toContain('Licencia HumanMade, plantilla 1')
    expect((await buildPublishTerms({ ...base, currentVersion: 2 }, TERMS_FETCH)).status === 'ok').toBe(true)
  })
  it('plantilla alterada o ausente => no se puede publicar', async () => {
    const tampered: FetchBytes = async (u) => {
      const b = await TERMS_FETCH(u)
      b[0] ^= 1
      return b
    }
    expect(await buildPublishTerms(base, tampered)).toEqual({ status: 'error', reason: 'template' })
    expect(await buildPublishTerms(base, async () => { throw new Error('x') })).toEqual({ status: 'error', reason: 'fetch' })
  })
})

// ---------------------------------------------------------------------------------------------------------------
function work(over: Partial<Work> = {}): Work {
  return {
    active: true,
    consent_ai_training_allowed: false,
    consent_declared_at: null,
    content_hash: CONTENT as unknown as Work['content_hash'],
    created_at: 1n,
    current_version: 0,
    description: '',
    id: 7n,
    owner: CREATOR,
    owner_seq: 1,
    title: 't',
    ...over,
  }
}

function mockPort(o: { sim?: SimOutcome; tx?: ('NOT_FOUND' | 'SUCCESS' | 'FAILED')[]; found?: bigint | null; work?: Work | null; listing?: Listing | null; send?: 'PENDING' | 'ERROR' | 'THROW' } = {}) {
  const seq = [...(o.tx ?? ['SUCCESS'])]
  const port: PublishPort = {
    getWork: vi.fn(async () => (o.work === undefined ? work({ consent_declared_at: 5n }) : o.work)),
    getListing: vi.fn(async () => o.listing ?? null),
    findOwnWorkByHash: vi.fn(async () => (o.found === undefined ? 7n : o.found)),
    simulate: vi.fn(
      async (): Promise<SimOutcome> =>
        o.sim ?? {
          ok: true,
          fee: 1n,
          prepared: { sign: async (ws: WalletSign) => { const r = await ws('XDR'); if (!r.ok) throw new SignFailure(r); return { hash: HASH, maxTime: 2_000_000_000 } } },
        },
    ),
    send: vi.fn(async () => {
      if (o.send === 'THROW') throw new Error('net')
      return o.send === 'ERROR' ? { status: 'ERROR' as const, code: 'txBadSeq' } : { status: 'PENDING' as const }
    }),
    getTransaction: vi.fn(async () => ({ status: seq.length > 1 ? seq.shift()! : seq[0] })),
  }
  return port
}

function run(a: StepArgs, port: PublishPort, over: Partial<StepDeps> = {}) {
  const states: StepState[] = []
  const d: StepDeps = {
    port,
    sign: async (xdr) => ({ ok: true, signedTxXdr: xdr, signerAddress: CREATOR }),
    isCurrent: () => true,
    sleep: async () => {},
    pollIntervalMs: 0,
    ...over,
  }
  return runStep(a, d, (s) => states.push(s)).then(() => states)
}

const REGISTER: StepArgs = { kind: 'register', owner: CREATOR, contentHash: CONTENT, title: 't', description: '' }
const CONSENT: StepArgs = { kind: 'consent', owner: CREATOR, workId: 7n, ai: false }
const PUBLISH: StepArgs = { kind: 'publish', owner: CREATOR, workId: 7n, expectedVersion: 1, termsHash: hexToBytes(HASH), price: 100_000_000n }
const last = (s: StepState[]) => s[s.length - 1]

describe('runStep: un paso on-chain', () => {
  it('register: simular -> firmar -> enviar -> polling -> confirmado con el work_id leido de la cadena', async () => {
    const port = mockPort({ tx: ['NOT_FOUND', 'SUCCESS'], found: 7n })
    const s = await run(REGISTER, port)
    const names = s.map((x) => x.s)
    expect(names.slice(0, 3)).toEqual(['simulating', 'awaiting_signature', 'submitting'])
    expect(names).toContain('pending')
    expect(last(s)).toEqual({ s: 'confirmed', hash: HASH, workId: 7n })
    expect(port.send).toHaveBeenCalledTimes(1)
  })
  it('consent: confirmado solo si get_work muestra el consentimiento', async () => {
    expect(last(await run(CONSENT, mockPort({ work: work({ consent_declared_at: 9n }) })))).toMatchObject({ s: 'confirmed' })
    const s = await run(CONSENT, mockPort({ work: work({ consent_declared_at: null }) }), { pollTimeoutMs: 0 })
    expect(last(s).s).toBe('unknown') // SUCCESS pero la lectura no lo confirma: desconocido, no exito
  })
  it('publish: confirmado solo si get_listing devuelve esa version y hash', async () => {
    const listing = { work: work({ current_version: 1 }), terms: { version: 1, terms_hash: hexToBytes(HASH) } } as unknown as Listing
    expect(last(await run(PUBLISH, mockPort({ listing })))).toMatchObject({ s: 'confirmed' })
    const other = { ...listing, terms: { version: 1, terms_hash: hexToBytes('ee'.repeat(32)) } } as unknown as Listing
    expect(last(await run(PUBLISH, mockPort({ listing: other })))).toMatchObject({ s: 'unknown' })
  })
  it('cancelacion de la wallet (-4) es cancelled, no failed, y no envia', async () => {
    const port = mockPort()
    const s = await run(REGISTER, port, { sign: async () => ({ ok: false, kind: 'cancelled', message: 'no' }) })
    expect(last(s)).toEqual({ s: 'cancelled', reason: 'user' })
    expect(port.send).not.toHaveBeenCalled()
  })
  it('error de wallet distinto de cancelacion es failed', async () => {
    const s = await run(REGISTER, mockPort(), { sign: async () => ({ ok: false, kind: 'wallet_error', message: 'boom' }) })
    expect(last(s)).toMatchObject({ s: 'failed', kind: 'wallet_error' })
  })
  it('error de contrato en la simulacion: expone el codigo (#3, #17) y no firma ni envia', async () => {
    for (const code of [3, 17]) {
      const port = mockPort({ sim: { ok: false, reason: 'contract', cls: { kind: 'humanmade', code } } })
      const s = await run(REGISTER, port)
      expect(last(s)).toMatchObject({ s: 'failed', kind: 'contract', code, msg: `contract.err.${code}` })
      expect(port.send).not.toHaveBeenCalled()
    }
  })
  it('cuenta/red cambia mientras se firma: se descarta, no se envia', async () => {
    let ok = true
    const port = mockPort()
    const s = await run(REGISTER, port, {
      isCurrent: () => ok,
      sign: async (xdr) => { ok = false; return { ok: true, signedTxXdr: xdr, signerAddress: CREATOR } },
    })
    expect(last(s)).toEqual({ s: 'cancelled', reason: 'account' })
    expect(port.send).not.toHaveBeenCalled()
  })
  it('envio con excepcion o timeout de polling => unknown y NUNCA reenvia solo', async () => {
    const p1 = mockPort({ send: 'THROW' })
    expect(last(await run(REGISTER, p1)).s).toBe('unknown')
    expect(p1.send).toHaveBeenCalledTimes(1)
    let t = 0
    const p2 = mockPort({ tx: ['NOT_FOUND'] })
    const s = await run(REGISTER, p2, { now: () => (t += 50_000) })
    expect(last(s)).toEqual({ s: 'unknown', hash: HASH })
    expect(p2.send).toHaveBeenCalledTimes(1)
  })
  it('envio rechazado y tx FAILED son failed con hash', async () => {
    expect(last(await run(REGISTER, mockPort({ send: 'ERROR' })))).toMatchObject({ s: 'failed', kind: 'send_rejected', msg: 'pub.fail.sendStale' })
    expect(last(await run(REGISTER, mockPort({ tx: ['FAILED'] })))).toMatchObject({ s: 'failed', kind: 'tx_failed', hash: HASH })
  })
  it('simulacion sin cuenta / error RPC', async () => {
    expect(last(await run(REGISTER, mockPort({ sim: { ok: false, reason: 'account_missing' } })))).toMatchObject({ kind: 'account_missing' })
    expect(last(await run(REGISTER, mockPort({ sim: { ok: false, reason: 'rpc' } })))).toMatchObject({ kind: 'sim_rpc' })
  })
})

describe('checkStep (consultar estado) y deriveStep (reanudar)', () => {
  const d = (port: PublishPort): StepDeps => ({ port, sign: async () => ({ ok: false, kind: 'wallet_error', message: '' }), isCurrent: () => true })
  it('si la cadena ya muestra el efecto, confirma sin firmar nada', async () => {
    const out: StepState[] = []
    await checkStep(CONSENT, HASH, d(mockPort({ work: work({ consent_declared_at: 3n }) })), (s) => out.push(s))
    expect(out).toEqual([{ s: 'confirmed', hash: HASH, workId: undefined }])
  })
  it('si no esta y la tx fallo => failed; si no => sigue desconocido', async () => {
    const o1: StepState[] = []
    await checkStep(CONSENT, HASH, d(mockPort({ work: work(), tx: ['FAILED'] })), (s) => o1.push(s))
    expect(last(o1).s).toBe('failed')
    const o2: StepState[] = []
    await checkStep(CONSENT, HASH, d(mockPort({ work: work(), tx: ['NOT_FOUND'] })), (s) => o2.push(s))
    expect(last(o2)).toEqual({ s: 'unknown', hash: HASH })
  })
  it('deriveStep sigue el estado real: sin obra 1, sin consentimiento 2, sin version 3, publicada 4', () => {
    expect(deriveStep(null)).toBe(1)
    expect(deriveStep({ consent_declared_at: null, current_version: 0 })).toBe(2)
    expect(deriveStep({ consent_declared_at: 5n, current_version: 0 })).toBe(3)
    expect(deriveStep({ consent_declared_at: 5n, current_version: 1 })).toBe(4)
  })
})

describe('progreso minimo en localStorage', () => {
  const mem = () => {
    const m = new Map<string, string>()
    return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  }
  it('guarda solo work_id y paso; se valida al leer', () => {
    const s = mem()
    saveProgress(s, CREATOR, { workId: '7', step: 2 })
    expect(JSON.parse(s.m.get(progressKey(CREATOR))!)).toEqual({ workId: '7', step: 2 })
    expect(loadProgress(s, CREATOR)).toEqual({ workId: 7n, step: 2 })
    s.m.set(progressKey(CREATOR), JSON.stringify({ workId: '0', step: 2 }))
    expect(loadProgress(s, CREATOR)).toBeNull()
    s.m.set(progressKey(CREATOR), JSON.stringify({ workId: '7', step: 9 }))
    expect(loadProgress(s, CREATOR)).toBeNull()
    s.m.set(progressKey(CREATOR), 'no-json')
    expect(loadProgress(s, CREATOR)).toBeNull()
    clearProgress(s, CREATOR)
    expect(s.m.size).toBe(0)
    expect(loadProgress(null, CREATOR)).toBeNull()
  })
})
