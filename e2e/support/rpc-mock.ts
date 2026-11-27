import type { Page, Route } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { Address, TransactionBuilder, nativeToScVal, scValToNative, xdr } from '@stellar/stellar-sdk'
import { PASSPHRASE, RPC_HOST } from './env'

/**
 * Intercepta el JSON-RPC de Soroban testnet.
 * - Por defecto pasa las LECTURAS a la red real (getNetwork, simulateTransaction, getLedgerEntries...).
 * - `sendTransaction` NUNCA pasa a la red real: sin stub explicito se registra como violacion
 *   y se responde con un error; la suite falla en `assertNoRealSends`. Un test jamas envia una tx.
 * - Un stub devuelve `result` (objeto) o `{ error }` (error JSON-RPC). Es un MOCK: nunca evidencia on-chain.
 */
export type RpcResult = Record<string, unknown>
export type RpcStub = (params: any, call: { method: string; id: unknown }) => RpcResult | { __rpcError: { code: number; message: string } } | Promise<RpcResult | { __rpcError: { code: number; message: string } } | 'passthrough'> | 'passthrough'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
}

export class RpcMock {
  readonly calls: { method: string; params: any; fn?: string }[] = []
  readonly forbiddenSends: string[] = []
  private readonly stubs = new Map<string, RpcStub>()
  /** Si es true, ningun metodo pasa a la red real (modo totalmente offline, p. ej. RT-01). */
  offline = false

  stub(method: string, fn: RpcStub | RpcResult): this {
    this.stubs.set(method, typeof fn === 'function' ? fn : () => fn)
    return this
  }
  /** Cuantas simulaciones de lectura del contrato se hicieron a la funcion `fn` (p. ej. 'get_listing'). */
  countFn(fn: string): number {
    return this.calls.filter((c) => c.fn === fn).length
  }
  /**
   * Stub por FUNCION del contrato: decodifica el XDR de la tx simulada y responde segun `fn`; las funciones sin entrada
   * pasan a la red real (p. ej. payment_token/interface_version del ConfigGate). MOCK: nunca evidencia on-chain.
   */
  stubFns(fns: Record<string, (args: unknown[]) => RpcResult | { __rpcError: { code: number; message: string } } | 'passthrough'>): this {
    return this.stub('simulateTransaction', (params) => {
      const d = decodeInvoke(params?.transaction)
      const f = d && fns[d.fn]
      return f ? f(d.args) : 'passthrough'
    })
  }
  count(method: string): number {
    return this.calls.filter((c) => c.method === method).length
  }
  assertNoRealSends(): void {
    if (this.forbiddenSends.length) throw new Error(`sendTransaction sin stub (bloqueado): ${this.forbiddenSends.length}`)
  }

  async install(page: Page): Promise<void> {
    await page.route(`**://${RPC_HOST}/**`, (route) => this.handle(route))
  }

  private async handle(route: Route): Promise<void> {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    let body: any
    try { body = JSON.parse(req.postData() ?? '{}') } catch { return route.abort() }
    const { method, params, id } = body
    const decoded = method === 'simulateTransaction' ? decodeInvoke(params?.transaction) : undefined
    this.calls.push({ method, params, fn: decoded?.fn })
    const stub = this.stubs.get(method)
    const reply = (payload: object) =>
      route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id, ...payload }) })

    if (stub) {
      const out = await stub(params, { method, id })
      if (out !== 'passthrough') return '__rpcError' in (out as object)
        ? reply({ error: (out as any).__rpcError })
        : reply({ result: out })
    } else if (method === 'sendTransaction') {
      this.forbiddenSends.push(String(params?.transaction ?? '').slice(0, 32))
      return reply({ error: { code: -32000, message: 'E2E: sendTransaction real bloqueado' } })
    }
    if (this.offline) return route.abort('connectionrefused')
    try {
      const response = await route.fetch()
      return await route.fulfill({ response, headers: { ...response.headers(), ...CORS } })
    } catch {
      return // el test termino mientras la lectura estaba en vuelo: no es un fallo
    }
  }
}

/** Decodifica {fn, args} de una tx InvokeHostFunction en base64 (o undefined si no es una invocacion). */
export function decodeInvoke(txXdr: unknown): { fn: string; args: unknown[] } | undefined {
  try {
    const tx: any = TransactionBuilder.fromXDR(String(txXdr), PASSPHRASE)
    const ic = tx.operations[0].func.invokeContract
    return { fn: ic.functionName.toString(), args: ic.args.map((a: xdr.ScVal) => scValToNative(a)) }
  } catch {
    return undefined
  }
}

export const rpcError = (code: number, message: string) => ({ __rpcError: { code, message } })

// ---------- Fixtures grabados de la red (scripts/qa/record-rpc-fixtures.mjs) ----------
const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures')
export type SimFixtureName =
  | 'purchase-ok' | 'purchase-insufficient-sac' | 'purchase-version-mismatch'
  | 'purchase-price-mismatch' | 'purchase-hash-mismatch' | 'purchase-self'
export function simFixture(name: SimFixtureName): RpcResult {
  return JSON.parse(readFileSync(path.join(fixturesDir, `sim-${name}.json`), 'utf8')).result
}

// ---------- Constructores de ScVal para respuestas de lectura sinteticas (solo mocks) ----------
const sym = (s: string) => xdr.ScVal.scvSymbol(s)
const struct = (fields: Record<string, xdr.ScVal>) =>
  xdr.ScVal.scvMap(
    Object.keys(fields).sort().map((k) => new xdr.ScMapEntry({ key: sym(k), val: fields[k]! })),
  )
export const sc = {
  u64: (n: bigint | number) => nativeToScVal(BigInt(n), { type: 'u64' }),
  u32: (n: number) => nativeToScVal(n, { type: 'u32' }),
  i128: (n: bigint | number) => nativeToScVal(BigInt(n), { type: 'i128' }),
  bool: (b: boolean) => xdr.ScVal.scvBool(b),
  str: (s: string) => xdr.ScVal.scvString(s),
  bytes: (hex: string) => xdr.ScVal.scvBytes(Buffer.from(hex, 'hex')),
  addr: (g: string) => new Address(g).toScVal(),
  none: () => xdr.ScVal.scvVoid(),
}

export interface WorkFields {
  id: bigint; owner: string; title: string; description: string; contentHash: string
  currentVersion: number; consentAi: boolean; consentDeclaredAt: bigint | null; createdAt: bigint; active: boolean; ownerSeq: number
}
export interface TermsFields {
  workId: bigint; version: number; price: bigint; termsHash: string; termsUri: string
  ai: boolean; consentDeclaredAt: bigint; publishedAt: bigint
}
export const workScVal = (w: WorkFields) =>
  struct({
    active: sc.bool(w.active), consent_ai_training_allowed: sc.bool(w.consentAi),
    consent_declared_at: w.consentDeclaredAt === null ? sc.none() : sc.u64(w.consentDeclaredAt),
    content_hash: sc.bytes(w.contentHash), created_at: sc.u64(w.createdAt), current_version: sc.u32(w.currentVersion),
    description: sc.str(w.description), id: sc.u64(w.id), owner: sc.addr(w.owner), owner_seq: sc.u32(w.ownerSeq), title: sc.str(w.title),
  })
export const termsScVal = (t: TermsFields) =>
  struct({
    ai_training_allowed: sc.bool(t.ai), consent_declared_at: sc.u64(t.consentDeclaredAt), price: sc.i128(t.price),
    published_at: sc.u64(t.publishedAt), terms_hash: sc.bytes(t.termsHash), terms_uri: sc.str(t.termsUri),
    version: sc.u32(t.version), work_id: sc.u64(t.workId),
  })
export const listingScVal = (w: WorkFields, t: TermsFields) => struct({ terms: termsScVal(t), work: workScVal(w) })

/** Respuesta `simulateTransaction` de lectura con un retval dado (sin transactionData: solo lecturas). */
export function readSimResult(retval: xdr.ScVal, latestLedger = 5_952_000): RpcResult {
  return { latestLedger, results: [{ auth: [], xdr: retval.toXDR('base64') }], minResourceFee: '0', events: [] }
}

/** Obra de ejemplo con campos sobreescribibles (titulo/descripcion con payloads XSS, etc.). */
export function sampleWork(over: Partial<WorkFields> = {}): WorkFields {
  return {
    id: 2n, owner: 'GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM', title: 'Obra de prueba', description: 'Descripcion de prueba',
    contentHash: 'd9b819e991839d02e3899e6b3e0d9e8a2d90c91f2b259cc5d0e0b103f9a47e2c', currentVersion: 1, consentAi: false,
    consentDeclaredAt: 1795783119n, createdAt: 1795783114n, active: true, ownerSeq: 1, ...over,
  }
}
export function sampleTerms(over: Partial<TermsFields> = {}): TermsFields {
  return {
    workId: 2n, version: 1, price: 100000000n, termsHash: '1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791',
    termsUri: '', ai: false, consentDeclaredAt: 1795783119n, publishedAt: 1795783124n, ...over,
  }
}

/**
 * Segundo seam (a exponer por FE-02, solo `--mode e2e`): window.__HM_TEST_RPC__ simula `send` y
 * `getTransaction` (PENDING/NOT_FOUND/SUCCESS/FAILED) y errores de simulacion con eventos de
 * diagnostico (SAC #10 = neg-6, HM #10 = neg-2a). FORMA EXACTA PENDIENTE de FE-02: este helper solo
 * lo asigna tal cual; ajustar el tipo cuando FE la publique. Es un MOCK: nunca evidencia on-chain.
 */
export async function installRpcSeam(page: Page, seam: Record<string, unknown>): Promise<void> {
  await page.addInitScript((s) => { (window as any).__HM_TEST_RPC__ = s }, seam)
}
