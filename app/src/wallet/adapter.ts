// Adaptador UNICO de wallet: el unico modulo que importa @stellar/freighter-api (guardado por source-guards).
// Reglas (INC3-WALLET-DEPENDENCY sec. 5/6, C5..C8): passphrase de testnet antes de firmar, address+networkPassphrase
// en la firma, signerAddress == address esperada, -4 = cancelado, signedTxXdr vacio nunca es exito.
// Nunca se piden ni se leen seeds o claves. `submit`/`submitUrl` no existen aqui: la wallet jamas envia.
import {
  getAddress as fGetAddress,
  getNetwork as fGetNetwork,
  isConnected as fIsConnected,
  requestAccess as fRequestAccess,
  signTransaction as fSignTransaction,
  WatchWalletChanges,
} from '@stellar/freighter-api'
import { TESTNET_PASSPHRASE } from '../config/network'
import { E2E, testWallet } from './testSeam'

export type SignResult =
  | { ok: true; signedTxXdr: string; signerAddress: string }
  | { ok: false; kind: 'cancelled' | 'wallet_error' | 'wrong_network' | 'signer_mismatch'; message: string }

export type ConnectResult =
  | { ok: true; address: string }
  | { ok: false; kind: 'not_installed' | 'denied' | 'error'; message: string }

export interface WalletChange {
  address: string
  networkPassphrase: string
}

interface FreighterErr {
  code?: number
  message?: string
}
const errMsg = (e: FreighterErr | undefined, fallback: string) => (e?.message ? String(e.message) : fallback)

export async function isInstalled(): Promise<boolean> {
  const tw = testWallet()
  if (tw) return tw.installed
  try {
    const r = await fIsConnected()
    return !r.error && r.isConnected === true
  } catch {
    return false
  }
}

/** Solo tras un gesto del usuario (clic): requestAccess abre la solicitud de permiso en la extension. */
export async function connect(): Promise<ConnectResult> {
  const tw = testWallet()
  if (tw) {
    if (!tw.installed) return { ok: false, kind: 'not_installed', message: 'not installed' }
    return tw.address ? { ok: true, address: tw.address } : { ok: false, kind: 'denied', message: 'no address' }
  }
  if (!(await isInstalled())) return { ok: false, kind: 'not_installed', message: 'not installed' }
  try {
    const r = await fRequestAccess()
    if (r.error || !r.address) return { ok: false, kind: 'denied', message: errMsg(r.error, 'denied') }
    return { ok: true, address: r.address }
  } catch (e) {
    return { ok: false, kind: 'error', message: e instanceof Error ? e.message : 'error' }
  }
}

/** Direccion actual sin pedir permiso (null si no hay permiso o no hay cuenta). */
export async function getAddress(): Promise<string | null> {
  const tw = testWallet()
  if (tw) return tw.installed && tw.address ? tw.address : null
  try {
    const r = await fGetAddress()
    return r.error || !r.address ? null : r.address
  } catch {
    return null
  }
}

export async function getNetworkPassphrase(): Promise<string | null> {
  const tw = testWallet()
  if (tw) return tw.installed ? (tw.networkPassphrase ?? TESTNET_PASSPHRASE) : null
  try {
    const r = await fGetNetwork()
    return r.error ? null : r.networkPassphrase
  } catch {
    return null
  }
}

/** Escucha cambios de cuenta o de red. Devuelve la funcion que detiene la escucha. */
export function watch(cb: (c: WalletChange) => void, intervalMs = 2000): () => void {
  if (E2E) {
    const snap = () => {
      const tw = testWallet()
      return { address: tw?.address ?? '', networkPassphrase: tw?.networkPassphrase ?? TESTNET_PASSPHRASE }
    }
    let last = snap()
    const id = setInterval(() => {
      const cur = snap()
      if (cur.address !== last.address || cur.networkPassphrase !== last.networkPassphrase) {
        last = cur
        cb(cur)
      }
    }, 250)
    return () => clearInterval(id)
  }
  const w = new WatchWalletChanges(intervalMs)
  w.watch((p) => {
    if (p.error) return
    cb({ address: p.address, networkPassphrase: p.networkPassphrase })
  })
  return () => w.stop()
}

/** Freighter no tiene "logout" por API: desconectar = descartar el estado local (lo hace WalletProvider). */
export function disconnect(): void {
  // Sin efectos en la extension; punto unico de salida para que la UI no toque la libreria.
}

/** Firma el XDR del comprador. La wallet NUNCA envia. */
export async function sign(xdr: string, opts: { address: string }): Promise<SignResult> {
  const tw = testWallet()
  if (tw) {
    if ((tw.networkPassphrase ?? TESTNET_PASSPHRASE) !== TESTNET_PASSPHRASE) {
      return { ok: false, kind: 'wrong_network', message: 'wrong network' }
    }
    tw.onSign?.(xdr)
    if (tw.signBehavior === 'cancel') return fromErr({ code: -4, message: 'The user rejected this request.' })
    if (tw.signBehavior === 'error') return fromErr({ code: -1, message: 'mock error' })
    return validate({ signedTxXdr: xdr, signerAddress: tw.signerAddress ?? tw.address }, opts.address)
  }
  // C5: la red se verifica ANTES de firmar.
  const net = await getNetworkPassphrase()
  if (net !== TESTNET_PASSPHRASE) return { ok: false, kind: 'wrong_network', message: 'wrong network' }
  try {
    const r = await fSignTransaction(xdr, { networkPassphrase: TESTNET_PASSPHRASE, address: opts.address })
    if (r.error) return fromErr(r.error)
    return validate(r, opts.address)
  } catch (e) {
    return { ok: false, kind: 'wallet_error', message: e instanceof Error ? e.message : 'error' }
  }
}

function fromErr(e: FreighterErr): SignResult {
  if (e.code === -4) return { ok: false, kind: 'cancelled', message: errMsg(e, 'cancelled') }
  return { ok: false, kind: 'wallet_error', message: errMsg(e, 'wallet error') }
}

function validate(r: { signedTxXdr?: string; signerAddress?: string }, expected: string): SignResult {
  if (!r.signedTxXdr) return { ok: false, kind: 'wallet_error', message: 'empty signature' } // C7
  if (r.signerAddress !== expected) return { ok: false, kind: 'signer_mismatch', message: 'signer mismatch' } // C6
  return { ok: true, signedTxXdr: r.signedTxXdr, signerAddress: r.signerAddress }
}
