// Maquina de estados de la compra (guia INC3 sec. 4-7). Sin React: se prueba con puertos MOCK.
// Invariantes: nunca se firma sin saldo suficiente; el hash se persiste ANTES de enviar; un resultado desconocido
// NUNCA repite la compra automaticamente; "confirmed" solo con getTransaction SUCCESS + licencia leida del contrato.
import type { License } from '../contract'
import type { HashLookup } from '../data/txHash'
import type { TextKey } from '../i18n'
import { errorMessageKey } from './classifyError'
import { clearPending, loadPending, saveConfirmedHash, savePending, type KeyValueStore } from './pending'
import { AccountMissingError, RESERVE_MARGIN, SignFailure, type PurchaseArgs, type PurchasePort, type SignedPurchase, type WalletSign } from './port'

export type FailKind =
  | 'insufficient'
  | 'contract'
  | 'sim_rpc'
  | 'account_missing'
  | 'wallet_error'
  | 'wrong_network'
  | 'signer_mismatch'
  | 'send_rejected'
  | 'tx_failed'

export type PurchaseState =
  | { s: 'idle' }
  | { s: 'verifying' }
  | { s: 'ready' }
  | { s: 'checking' }
  | { s: 'simulating' }
  | { s: 'awaiting_signature' }
  | { s: 'submitting'; hash: string }
  | { s: 'pending'; hash: string }
  | {
      s: 'confirmed'
      hash: string | null
      licenseId: bigint
      license: License | null
      /** I3-SEC-03: hash de localStorage que NO se pudo verificar; se muestra como texto sin enlace. */
      unverifiedHash?: string
    }
  | { s: 'failed'; kind: FailKind; msg: TextKey; params?: Record<string, string>; hash?: string }
  | { s: 'cancelled'; reason: 'user' | 'account' }
  | { s: 'unknown'; hash: string }

export interface FlowDeps {
  port: PurchasePort
  sign: WalletSign
  store: KeyValueStore | null
  /** false si cambio la cuenta/red o se desmonto: se aborta antes de enviar. */
  isCurrent: () => boolean
  now?: () => number
  sleep?: (ms: number) => Promise<void>
  pollTimeoutMs?: number
  pollIntervalMs?: number
  /**
   * BUG-UI-02: recupera el hash VERIFICADO de una licencia ya existente (evento `license_purchased` en el ledger exacto)
   * cuando la re-entrada no tiene un pendiente local. Es `resolveLicenseHash` inyectado; si falta, no se recupera.
   */
  resolveHash?: (license: License) => Promise<HashLookup>
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export const sendReject = (code: string): { msg: TextKey; params?: Record<string, string> } => {
  const c = code.toLowerCase().replace(/_/g, '') // txBAD_SEQ y txbad_seq -> txbadseq
  if (c.includes('badseq') || c.includes('toolate')) return { msg: 'buy.fail.sendStale' }
  if (c.includes('insufficientfee')) return { msg: 'buy.fail.sendFee' }
  return { msg: 'buy.fail.send', params: { code } }
}

/** Lee el recibo real: find_license (fuente de verdad) + get_license. Reintenta unas veces por latencia del RPC. */
async function readReceipt(a: PurchaseArgs, d: FlowDeps, hash: string | null): Promise<PurchaseState | null> {
  const sleep = d.sleep ?? defaultSleep
  for (let i = 0; i < 4; i++) {
    const id = await d.port.findLicense(a.workId, a.buyer, a.version)
    if (id !== null) {
      let license: License | null = null
      try {
        license = await d.port.getLicense(id)
      } catch {
        /* recibo parcial: el id sigue siendo real */
      }
      return { s: 'confirmed', hash, licenseId: id, license }
    }
    await sleep(1500)
  }
  return null
}

async function verifyLocalHash(d: FlowDeps, hash: string, license: License | null): Promise<boolean> {
  if (!license || !/^[0-9a-f]{64}$/.test(hash)) return false
  try {
    const st = await d.port.getTransaction(hash)
    return st.status === 'SUCCESS' && st.ledger === license.ledger
  } catch {
    return false
  }
}

async function poll(a: PurchaseArgs, hash: string, maxTime: number | undefined, d: FlowDeps, emit: (s: PurchaseState) => void): Promise<void> {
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
      const r = await readReceipt(a, d, hash)
      if (r) {
        clearPending(d.store, a.buyer, a.workId, a.version)
        if (r.s === 'confirmed') saveConfirmedHash(d.store, { hash, licenseId: r.licenseId.toString(), buyer: a.buyer })
        emit(r)
      } else emit({ s: 'unknown', hash })
      return
    }
    if (st.status === 'FAILED') {
      clearPending(d.store, a.buyer, a.workId, a.version)
      emit({ s: 'failed', kind: 'tx_failed', msg: 'buy.fail.txFailed', hash })
      return
    }
    if (maxTime && st.latestLedgerCloseTime && st.latestLedgerCloseTime > maxTime) {
      // Expiro sin aplicarse: ya no puede aplicarse. Ultima comprobacion de la licencia.
      const id = await d.port.findLicense(a.workId, a.buyer, a.version)
      if (id === null) {
        clearPending(d.store, a.buyer, a.workId, a.version)
        emit({ s: 'failed', kind: 'send_rejected', msg: 'buy.fail.sendStale', hash })
        return
      }
    }
    await sleep(d.pollIntervalMs ?? 2000)
  }
  emit({ s: 'unknown', hash }) // timeout = estado desconocido, NO fallo
}

/** Compra completa: saldo -> simulacion -> firma -> persistir hash -> envio -> polling -> recibo. */
export async function runPurchase(a: PurchaseArgs, d: FlowDeps, emit: (s: PurchaseState) => void): Promise<void> {
  const now = d.now ?? Date.now
  const sleep = d.sleep ?? defaultSleep
  emit({ s: 'simulating' })
  let balance: bigint
  try {
    balance = await d.port.balance(a.buyer)
  } catch (e) {
    if (e instanceof AccountMissingError) emit({ s: 'failed', kind: 'account_missing', msg: 'buy.fail.noAccount' })
    else emit({ s: 'failed', kind: 'sim_rpc', msg: 'buy.fail.sim' })
    return
  }
  const prefilter = a.price + RESERVE_MARGIN
  if (balance < prefilter) {
    emit({ s: 'failed', kind: 'insufficient', msg: 'buy.fail.insufficient', params: { required: prefilter.toString(), available: balance.toString() } })
    return
  }
  let sim
  try {
    sim = await d.port.simulatePurchase(a)
  } catch {
    emit({ s: 'failed', kind: 'sim_rpc', msg: 'buy.fail.sim' })
    return
  }
  if (!sim.ok) {
    if (sim.reason === 'account_missing') emit({ s: 'failed', kind: 'account_missing', msg: 'buy.fail.noAccount' })
    else if (sim.reason !== 'contract') emit({ s: 'failed', kind: 'sim_rpc', msg: 'buy.fail.sim' })
    else {
      const kind: FailKind = sim.cls.kind === 'insufficient_funds' ? 'insufficient' : 'contract'
      emit({ s: 'failed', kind, msg: errorMessageKey(sim.cls) })
    }
    return
  }
  const required = a.price + sim.fee + RESERVE_MARGIN
  if (balance < required) {
    emit({ s: 'failed', kind: 'insufficient', msg: 'buy.fail.insufficient', params: { required: required.toString(), available: balance.toString() } })
    return
  }
  if (!d.isCurrent()) return emit({ s: 'cancelled', reason: 'account' })

  emit({ s: 'awaiting_signature' })
  let signed: SignedPurchase
  try {
    signed = await sim.prepared.sign(d.sign)
  } catch (e) {
    const r = e instanceof SignFailure ? e.result : { kind: 'wallet_error' as const, message: e instanceof Error ? e.message : 'error' }
    if (r.kind === 'cancelled') emit({ s: 'cancelled', reason: 'user' })
    else if (r.kind === 'wrong_network') emit({ s: 'failed', kind: 'wrong_network', msg: 'buy.fail.network' })
    else if (r.kind === 'signer_mismatch') emit({ s: 'failed', kind: 'signer_mismatch', msg: 'buy.fail.signer' })
    else emit({ s: 'failed', kind: 'wallet_error', msg: 'buy.fail.wallet', params: { message: r.message } })
    return
  }
  // Cambio de cuenta/red mientras se firmaba: se descarta la tx firmada, NO se envia.
  if (!d.isCurrent()) return emit({ s: 'cancelled', reason: 'account' })

  // Persistir ANTES de enviar (solo para recuperar el hash).
  savePending(d.store, { hash: signed.hash, workId: a.workId.toString(), version: a.version, buyer: a.buyer, ts: now(), maxTime: signed.maxTime })
  emit({ s: 'submitting', hash: signed.hash })
  let status = 'PENDING'
  for (let i = 0; i < 3; i++) {
    let r
    try {
      r = await d.port.send(signed)
    } catch {
      emit({ s: 'unknown', hash: signed.hash }) // pudo haberse enviado: nunca reintentar solo
      return
    }
    if (r.status === 'ERROR') {
      clearPending(d.store, a.buyer, a.workId, a.version)
      const m = sendReject(r.code)
      emit({ s: 'failed', kind: 'send_rejected', msg: m.msg, params: m.params, hash: signed.hash })
      return
    }
    status = r.status
    if (r.status !== 'TRY_AGAIN_LATER') break
    await sleep(2000) // reenviar el MISMO XDR firmado es seguro
  }
  if (status === 'TRY_AGAIN_LATER') {
    emit({ s: 'unknown', hash: signed.hash })
    return
  }
  await poll(a, signed.hash, signed.maxTime, d, emit)
}

/**
 * Re-entrada / "Consultar estado": find_license primero (fuente de verdad), luego getTransaction(hash).
 * Jamas inicia una compra nueva. Devuelve el estado a mostrar (ready si no hay nada pendiente).
 */
export async function resumePurchase(a: PurchaseArgs, d: FlowDeps, emit: (s: PurchaseState) => void): Promise<void> {
  const pend = loadPending(d.store, a.buyer, a.workId, a.version)
  let id: bigint | null
  try {
    id = await d.port.findLicense(a.workId, a.buyer, a.version)
  } catch {
    emit(pend ? { s: 'unknown', hash: pend.hash } : { s: 'ready' })
    return
  }
  if (id !== null) {
    clearPending(d.store, a.buyer, a.workId, a.version)
    let license: License | null = null
    try {
      license = await d.port.getLicense(id)
    } catch {
      /* recibo parcial */
    }
    // I3-SEC-03: el hash de localStorage solo se muestra como enlace si getTransaction lo confirma
    // (SUCCESS y mismo ledger que la licencia leida del contrato).
    const verified = pend ? await verifyLocalHash(d, pend.hash, license) : false
    let hash: string | null = pend && verified ? pend.hash : null
    let unverifiedHash = pend && !verified ? pend.hash : undefined
    if (hash === null && license && d.resolveHash) {
      // Sin pendiente local (ya borrado) o sin verificar: se intenta el mecanismo existente (evento en ledger).
      try {
        const r = await d.resolveHash(license)
        if (r.status === 'verified') {
          hash = r.hash
          unverifiedHash = undefined
        }
      } catch {
        /* sin hash verificable: el recibo conserva el texto de "no disponible" */
      }
    }
    emit({ s: 'confirmed', hash, licenseId: id, license, ...(unverifiedHash ? { unverifiedHash } : {}) })
    return
  }
  if (!pend) return emit({ s: 'ready' })
  let st
  try {
    st = await d.port.getTransaction(pend.hash)
  } catch {
    emit({ s: 'unknown', hash: pend.hash })
    return
  }
  if (st.status === 'FAILED') {
    clearPending(d.store, a.buyer, a.workId, a.version)
    emit({ s: 'failed', kind: 'tx_failed', msg: 'buy.fail.txFailed', hash: pend.hash })
  } else if (st.status === 'SUCCESS') {
    const r = await readReceipt(a, d, pend.hash)
    if (r && r.s === 'confirmed') {
      clearPending(d.store, a.buyer, a.workId, a.version)
      // I3-SEC-03: SUCCESS ya consultado arriba; falta que el ledger coincida con el de la licencia del contrato.
      if (r.license && st.ledger === r.license.ledger && /^[0-9a-f]{64}$/.test(pend.hash)) {
        saveConfirmedHash(d.store, { hash: pend.hash, licenseId: r.licenseId.toString(), buyer: a.buyer })
        return emit(r)
      }
      return emit({ ...r, hash: null, unverifiedHash: pend.hash })
    }
    emit(r ?? { s: 'unknown', hash: pend.hash })
  } else if (pend.maxTime && st.latestLedgerCloseTime && st.latestLedgerCloseTime > pend.maxTime) {
    // NOT_FOUND y vencida: no puede aplicarse; se permite una compra nueva (nueva tx).
    clearPending(d.store, a.buyer, a.workId, a.version)
    emit({ s: 'ready' })
  } else {
    await poll(a, pend.hash, pend.maxTime, d, emit)
  }
}
