// Maquina de estados de UN paso on-chain de la publicacion: simular -> firmar -> enviar -> polling -> lectura.
// Sin React: se prueba con puertos MOCK. Invariantes (igual que la compra): nunca se firma si cambio la cuenta/red;
// un resultado desconocido NUNCA reenvia solo; "confirmed" solo con getTransaction SUCCESS + lectura on-chain coherente.
import type { TextKey } from '../i18n'
import { errorMessageKey } from '../purchase/classifyError'
import { SignFailure, type SignedPurchase, type WalletSign } from '../purchase/port'
import type { PublishPort, StepArgs } from './port'

export type StepFail =
  | 'contract'
  | 'sim_rpc'
  | 'account_missing'
  | 'wallet_error'
  | 'wrong_network'
  | 'signer_mismatch'
  | 'send_rejected'
  | 'tx_failed'

export type StepState =
  | { s: 'idle' }
  | { s: 'simulating' }
  | { s: 'awaiting_signature' }
  | { s: 'submitting'; hash: string }
  | { s: 'pending'; hash: string }
  | { s: 'confirmed'; hash: string | null; workId?: bigint }
  | { s: 'failed'; kind: StepFail; msg: TextKey; code?: number; params?: Record<string, string>; hash?: string }
  | { s: 'cancelled'; reason: 'user' | 'account' }
  | { s: 'unknown'; hash: string | null }

export const BUSY_STEP: StepState['s'][] = ['simulating', 'awaiting_signature', 'submitting', 'pending']
export const isBusy = (s: StepState): boolean => BUSY_STEP.includes(s.s)

export interface StepDeps {
  port: PublishPort
  sign: WalletSign
  /** false si cambio la cuenta/red o se desmonto: se aborta antes de enviar. */
  isCurrent: () => boolean
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  pollTimeoutMs?: number
  pollIntervalMs?: number
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export const sendReject = (code: string): { msg: TextKey; params?: Record<string, string> } => {
  const c = code.toLowerCase().replace(/_/g, '') // txBAD_SEQ y txbad_seq -> txbadseq
  if (c.includes('badseq') || c.includes('toolate')) return { msg: 'pub.fail.sendStale' }
  if (c.includes('insufficientfee')) return { msg: 'pub.fail.sendFee' }
  return { msg: 'pub.fail.send', params: { code } }
}

/** Lectura on-chain que prueba que el paso se aplico. null = todavia no (o la lectura fallo). */
export async function readStep(a: StepArgs, port: PublishPort): Promise<{ workId?: bigint } | null> {
  try {
    if (a.kind === 'register') {
      const id = await port.findOwnWorkByHash(a.owner, hex(a.contentHash))
      return id === null ? null : { workId: id }
    }
    if (a.kind === 'consent') {
      const w = await port.getWork(a.workId)
      return w && w.consent_declared_at !== null ? {} : null
    }
    const l = await port.getListing(a.workId)
    return l && l.terms.version >= a.expectedVersion && hex(l.terms.terms_hash) === hex(a.termsHash) ? {} : null
  } catch {
    return null
  }
}

const hex = (b: Uint8Array): string => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')

async function readWithRetry(a: StepArgs, d: StepDeps, hash: string | null): Promise<StepState | null> {
  const sleep = d.sleep ?? defaultSleep
  for (let i = 0; i < 4; i++) {
    const r = await readStep(a, d.port)
    if (r) return { s: 'confirmed', hash, workId: r.workId }
    await sleep(1500)
  }
  return null
}

async function poll(a: StepArgs, hash: string, maxTime: number, d: StepDeps, emit: (s: StepState) => void): Promise<void> {
  const now = d.now ?? Date.now
  const sleep = d.sleep ?? defaultSleep
  const deadline = now() + (d.pollTimeoutMs ?? 90_000)
  emit({ s: 'pending', hash })
  while (now() < deadline) {
    if (!d.isCurrent()) return
    let st
    try {
      st = await d.port.getTransaction(hash)
    } catch {
      await sleep(d.pollIntervalMs ?? 2000)
      continue
    }
    if (st.status === 'SUCCESS') {
      const r = await readWithRetry(a, d, hash)
      emit(r ?? { s: 'unknown', hash })
      return
    }
    if (st.status === 'FAILED') {
      emit({ s: 'failed', kind: 'tx_failed', msg: 'pub.fail.txFailed', hash })
      return
    }
    if (maxTime && st.latestLedgerCloseTime && st.latestLedgerCloseTime > maxTime) {
      const r = await readStep(a, d.port)
      if (r) return emit({ s: 'confirmed', hash, workId: r.workId })
      emit({ s: 'failed', kind: 'send_rejected', msg: 'pub.fail.sendStale', hash })
      return
    }
    await sleep(d.pollIntervalMs ?? 2000)
  }
  emit({ s: 'unknown', hash }) // timeout = desconocido, NO fallo
}

/** Un paso completo. La cancelacion de la wallet (-4) es `cancelled`, distinta de cualquier `failed`. */
export async function runStep(a: StepArgs, d: StepDeps, emit: (s: StepState) => void): Promise<void> {
  emit({ s: 'simulating' })
  let sim
  try {
    sim = await d.port.simulate(a)
  } catch {
    return emit({ s: 'failed', kind: 'sim_rpc', msg: 'pub.fail.sim' })
  }
  if (!sim.ok) {
    if (sim.reason === 'account_missing') return emit({ s: 'failed', kind: 'account_missing', msg: 'pub.fail.noAccount' })
    if (sim.reason !== 'contract') return emit({ s: 'failed', kind: 'sim_rpc', msg: 'pub.fail.sim' })
    return emit({
      s: 'failed',
      kind: 'contract',
      msg: errorMessageKey(sim.cls),
      code: sim.cls.kind === 'humanmade' ? sim.cls.code : undefined,
    })
  }
  if (!d.isCurrent()) return emit({ s: 'cancelled', reason: 'account' })

  emit({ s: 'awaiting_signature' })
  let signed: SignedPurchase
  try {
    signed = await sim.prepared.sign(d.sign)
  } catch (e) {
    const r = e instanceof SignFailure ? e.result : { kind: 'wallet_error' as const, message: e instanceof Error ? e.message : 'error' }
    if (r.kind === 'cancelled') return emit({ s: 'cancelled', reason: 'user' })
    if (r.kind === 'wrong_network') return emit({ s: 'failed', kind: 'wrong_network', msg: 'pub.fail.network' })
    if (r.kind === 'signer_mismatch') return emit({ s: 'failed', kind: 'signer_mismatch', msg: 'pub.fail.signer' })
    return emit({ s: 'failed', kind: 'wallet_error', msg: 'pub.fail.wallet', params: { message: r.message } })
  }
  // Cambio de cuenta/red mientras se firmaba: se descarta la tx firmada, NO se envia.
  if (!d.isCurrent()) return emit({ s: 'cancelled', reason: 'account' })

  emit({ s: 'submitting', hash: signed.hash })
  const sleep = d.sleep ?? defaultSleep
  let status = 'PENDING'
  for (let i = 0; i < 3; i++) {
    let r
    try {
      r = await d.port.send(signed)
    } catch {
      return emit({ s: 'unknown', hash: signed.hash }) // pudo haberse enviado: nunca reintentar solo
    }
    if (r.status === 'ERROR') {
      const m = sendReject(r.code)
      return emit({ s: 'failed', kind: 'send_rejected', msg: m.msg, params: m.params, hash: signed.hash })
    }
    status = r.status
    if (r.status !== 'TRY_AGAIN_LATER') break
    await sleep(2000) // reenviar el MISMO XDR firmado es seguro
  }
  if (status === 'TRY_AGAIN_LATER') return emit({ s: 'unknown', hash: signed.hash })
  await poll(a, signed.hash, signed.maxTime, d, emit)
}

/** "Consultar estado" tras `unknown`: lee el efecto on-chain (fuente de verdad) y, si no esta, la tx. Nunca firma ni envia. */
export async function checkStep(a: StepArgs, hash: string | null, d: StepDeps, emit: (s: StepState) => void): Promise<void> {
  const r = await readStep(a, d.port)
  if (r) return emit({ s: 'confirmed', hash, workId: r.workId })
  if (hash) {
    try {
      const st = await d.port.getTransaction(hash)
      if (st.status === 'FAILED') return emit({ s: 'failed', kind: 'tx_failed', msg: 'pub.fail.txFailed', hash })
    } catch {
      /* sigue desconocido */
    }
  }
  emit({ s: 'unknown', hash })
}

/** Paso a mostrar segun el estado REAL de la obra (resume sin repetir pasos confirmados). */
export type WizardStep = 1 | 2 | 3 | 4
export function deriveStep(work: { consent_declared_at: bigint | null; current_version: number } | null): WizardStep {
  if (!work) return 1
  if (work.consent_declared_at === null) return 2
  if (work.current_version < 1) return 3
  return 4
}
