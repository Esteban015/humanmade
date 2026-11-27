// Puerto de publicacion (register_work -> declare_consent -> publish_terms). Mismo patron que purchase/port.ts:
// implementacion REAL (testnet, SDK, config validada) y de PRUEBA (solo e2e, jamas toca la red).
import { rpc } from '@stellar/stellar-sdk'
import type { Listing, Work } from '../contract'
import { createLicenseRegistryClient } from '../contract'
import { getValidatedConfig } from '../config'
import { bytesToHex } from '../lib/hex'
import { classifyContractError, decodeDiagnosticEvents } from '../purchase/classifyError'
import {
  SignFailure,
  rpcGetTransaction,
  rpcSend,
  signAssembled,
  type SendOutcome,
  type SignedTx,
  type SimOutcome,
  type TxStatus,
} from '../purchase/port'
import { E2E, testRpc, testWallet, type HmPublishStep, type HmSim } from '../wallet/testSeam'

export type PublishStepKind = HmPublishStep

export type StepArgs =
  | { kind: 'register'; owner: string; contentHash: Uint8Array; title: string; description: string }
  | { kind: 'consent'; owner: string; workId: bigint; ai: boolean }
  | { kind: 'publish'; owner: string; workId: bigint; expectedVersion: number; termsHash: Uint8Array; price: bigint }

export interface PublishPort {
  /** get_work. null si la obra no existe (#1). Lanza ante error de red/RPC. */
  getWork(workId: bigint): Promise<Work | null>
  /** get_listing (solo existe con terminos publicados). null si no hay (#1/#7). */
  getListing(workId: bigint): Promise<Listing | null>
  /** Busca entre las obras del owner la que tiene ese content_hash (works_of_owner + get_work). */
  findOwnWorkByHash(owner: string, contentHashHex: string): Promise<bigint | null>
  simulate(step: StepArgs): Promise<SimOutcome>
  send(signed: { hash: string; maxTime: number }): Promise<SendOutcome>
  getTransaction(hash: string): Promise<TxStatus>
}

const PAGE = 20
const MAX_SCAN = 200

// ---------------------------------------------------------------------------------------------------------------
// REAL
// ---------------------------------------------------------------------------------------------------------------
export function createRealPublishPort(): PublishPort {
  const cfg = getValidatedConfig()
  const server = new rpc.Server(cfg.rpcUrl)
  const signedByHash = new Map<string, SignedTx>()
  const notFound = (e: unknown) => /#1\b|WorkNotFound/.test(e instanceof Error ? e.message : String(e))

  const getWork = async (workId: bigint): Promise<Work | null> => {
    try {
      const r = (await createLicenseRegistryClient().get_work({ work_id: workId })).result
      return r.isOk() ? r.unwrap() : null
    } catch (e) {
      if (notFound(e)) return null
      throw e
    }
  }

  return {
    getWork,
    async getListing(workId) {
      try {
        const r = (await createLicenseRegistryClient().get_listing({ work_id: workId })).result
        return r.isOk() ? r.unwrap() : null
      } catch (e) {
        if (notFound(e) || /#7\b|NotPublished/.test(e instanceof Error ? e.message : '')) return null
        throw e
      }
    },
    async findOwnWorkByHash(owner, hex) {
      const client = createLicenseRegistryClient()
      const count = (await client.owner_work_count({ owner })).result
      for (let start = 0; start < Math.min(count, MAX_SCAN); start += PAGE) {
        const ids = (await client.works_of_owner({ owner, start, limit: PAGE })).result
        for (const id of ids) {
          const w = await getWork(id)
          if (w && bytesToHex(w.content_hash) === hex) return w.id
        }
      }
      return null
    },
    async simulate(step) {
      let tx
      try {
        const c = createLicenseRegistryClient({ publicKey: step.owner })
        const opt = { timeoutInSeconds: 120 }
        tx =
          step.kind === 'register'
            ? await c.register_work({ owner: step.owner, content_hash: step.contentHash, title: step.title, description: step.description }, opt)
            : step.kind === 'consent'
              ? await c.declare_consent({ owner: step.owner, work_id: step.workId, rights_declared: true, ai_training_allowed: step.ai }, opt)
              : await c.publish_terms(
                  { owner: step.owner, work_id: step.workId, expected_version: step.expectedVersion, terms_hash: step.termsHash, price: step.price, terms_uri: '' },
                  opt,
                )
      } catch (e) {
        return { ok: false, reason: /not found|account/i.test(e instanceof Error ? e.message : '') ? 'account_missing' : 'rpc' }
      }
      const sim = tx.simulation
      if (!sim) return { ok: false, reason: 'rpc' }
      if (rpc.Api.isSimulationError(sim)) {
        return { ok: false, reason: 'contract', cls: classifyContractError(sim.events, cfg.sacId, cfg.contractId) }
      }
      if (rpc.Api.isSimulationRestore(sim) || !tx.built) return { ok: false, reason: 'rpc' }
      const assembled = tx
      return {
        ok: true,
        fee: BigInt(tx.built.fee),
        prepared: { sign: (walletSign) => signAssembled(assembled, walletSign, signedByHash) },
      }
    },
    async send(signed) {
      const tx = signedByHash.get(signed.hash)
      if (!tx) throw new Error('signed tx not found')
      return rpcSend(server, tx)
    },
    getTransaction: (hash) => rpcGetTransaction(server, hash),
  }
}

// ---------------------------------------------------------------------------------------------------------------
// PRUEBA (solo e2e). Todo MOCK; forma del seam en wallet/testSeam.ts (HmTestPublish).
// ---------------------------------------------------------------------------------------------------------------
interface MockChain {
  workId: bigint | null
  owner: string
  contentHash: Uint8Array
  title: string
  description: string
  consent: boolean
  ai: boolean
  version: number
  price: bigint
  termsHash: Uint8Array
}

const DEFAULT_HASH: Record<PublishStepKind, string> = { register: 'a', consent: 'b', publish: 'c' }

export function createTestPublishPort(): PublishPort {
  let chain: MockChain | null = null
  let seeded = false
  const polls: Record<PublishStepKind, number> = { register: 0, consent: 0, publish: 0 }
  const last: Partial<Record<PublishStepKind, StepArgs>> = {}
  const seam = () => testRpc().publish ?? {}
  const hashOf = (k: PublishStepKind) => seam().hash?.[k] ?? testRpc().hash ?? DEFAULT_HASH[k].repeat(64)
  // hash -> paso, registrado al firmar (si un mismo hash se reutiliza, gana el paso firmado mas reciente).
  const signedKinds = new Map<string, PublishStepKind>()
  const kindOfHash = (h: string): PublishStepKind => signedKinds.get(h) ?? 'register'
  const testOwner = (): string =>
    last.register?.owner ?? last.consent?.owner ?? last.publish?.owner ?? testWallet()?.address ?? ''

  const seed = (owner: string): void => {
    if (seeded) return
    seeded = true
    const iw = seam().initialWork
    if (iw)
      chain = {
        workId: BigInt(iw.id),
        owner,
        contentHash: new Uint8Array(32).fill(1),
        title: '[MOCK] obra de prueba',
        description: '',
        consent: iw.consentDeclared,
        ai: seam().consentAi ?? false,
        version: iw.currentVersion,
        price: 100000000n,
        termsHash: new Uint8Array(32).fill(2),
      }
  }
  const workOf = (c: MockChain): Work => ({
    active: true,
    consent_ai_training_allowed: c.ai,
    consent_declared_at: c.consent ? 1_764_000_000n : null,
    content_hash: c.contentHash as unknown as Work['content_hash'],
    created_at: 1_764_000_000n,
    current_version: c.version,
    description: c.description,
    id: c.workId!,
    owner: c.owner,
    owner_seq: 1,
    title: c.title,
  })

  // MOCK: aplica el efecto del paso confirmado sobre la cadena simulada.
  const apply = (kind: PublishStepKind): void => {
    const a = last[kind]
    if (!a) return
    if (a.kind === 'register') {
      chain = {
        workId: BigInt(seam().workId ?? '7'),
        owner: a.owner,
        contentHash: a.contentHash,
        title: a.title,
        description: a.description,
        consent: false,
        ai: false,
        version: 0,
        price: 0n,
        termsHash: new Uint8Array(32),
      }
    } else if (chain && a.kind === 'consent') {
      chain.consent = true
      chain.ai = a.ai
    } else if (chain && a.kind === 'publish') {
      chain.version = a.expectedVersion
      chain.price = a.price
      chain.termsHash = a.termsHash
    }
  }

  const simFor = (k: PublishStepKind): HmSim => seam().simulation?.[k] ?? testRpc().simulation ?? 'ok'

  return {
    async getWork(id) {
      seed(testOwner())
      return chain && chain.workId === id ? workOf(chain) : null
    },
    async getListing(id) {
      seed(testOwner())
      if (!chain || chain.workId !== id || chain.version < 1) return null
      return {
        work: workOf(chain),
        terms: {
          ai_training_allowed: chain.ai,
          consent_declared_at: 1_764_000_000n,
          price: chain.price,
          published_at: BigInt(Math.floor(Date.now() / 1000)),
          terms_hash: chain.termsHash as unknown as Listing['terms']['terms_hash'],
          terms_uri: '',
          version: chain.version,
          work_id: id,
        },
      }
    },
    async findOwnWorkByHash(owner, hex) {
      seed(owner)
      if (chain?.workId && bytesToHex(chain.contentHash) === hex) return chain.workId
      const e = seam().existingWorkId
      return e == null ? null : BigInt(e)
    },
    async simulate(step) {
      seed(step.owner)
      last[step.kind] = step
      const sim = simFor(step.kind)
      if (sim === 'no_account') return { ok: false, reason: 'account_missing' }
      if (sim === 'rpc_error') return { ok: false, reason: 'rpc' }
      if (typeof sim === 'object') {
        const cfg = getValidatedConfig()
        return { ok: false, reason: 'contract', cls: classifyContractError(decodeDiagnosticEvents(sim.events), cfg.sacId, cfg.contractId) }
      }
      return {
        ok: true,
        fee: BigInt(testRpc().fee ?? '2653836'),
        prepared: {
          async sign(walletSign) {
            const r = await walletSign('MOCK-UNSIGNED-XDR')
            if (!r.ok) throw new SignFailure(r)
            polls[step.kind] = 0
            signedKinds.set(hashOf(step.kind), step.kind)
            return { hash: hashOf(step.kind), maxTime: Math.floor(Date.now() / 1000) + 120 }
          },
        },
      }
    },
    async send(signed) {
      const s = seam().send?.[kindOfHash(signed.hash)] ?? testRpc().send ?? 'PENDING'
      if (s === 'THROW') throw new Error('mock send failure')
      if (s.startsWith('ERROR:')) return { status: 'ERROR', code: s.slice(6) }
      if (s === 'TRY_AGAIN_LATER') return { status: 'TRY_AGAIN_LATER' }
      if (s === 'DUPLICATE') return { status: 'DUPLICATE' }
      return { status: 'PENDING' }
    },
    async getTransaction(hash) {
      const kind = kindOfHash(hash)
      const seq = seam().getTransaction?.[kind] ?? testRpc().getTransaction ?? ['SUCCESS']
      const item = seq[Math.min(polls[kind]++, seq.length - 1)]
      const status = (typeof item === 'string' ? item : item.status) as TxStatus['status']
      const events = typeof item === 'object' && item.events ? decodeDiagnosticEvents(item.events) : undefined
      if (status === 'SUCCESS') apply(kind)
      return { status, events, latestLedgerCloseTime: testRpc().latestLedgerCloseTime }
    },
  }
}

let port: PublishPort | null = null
export function getPublishPort(): PublishPort {
  port ??= E2E ? createTestPublishPort() : createRealPublishPort()
  return port
}
