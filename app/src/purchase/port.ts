// Puerto de RPC/contrato para la compra. Dos implementaciones: real (testnet, SDK) y de prueba (solo modo e2e,
// jamas toca la red). El flujo (flow.ts) solo conoce la interfaz, asi se testea con dobles identificados como mock.
import { Account, Address, Contract, TransactionBuilder, rpc, scValToNative, type Transaction, type xdr } from '@stellar/stellar-sdk'
import type { License } from '../contract'
import { createLicenseRegistryClient } from '../contract'
import { getValidatedConfig } from '../config'
import { TESTNET_PASSPHRASE } from '../config/network'
import { bytesToHex } from '../lib/hex'
import { E2E, testRpc } from '../wallet/testSeam'
import type { SignResult } from '../wallet/adapter'
import { classifyContractError, decodeDiagnosticEvents, type ContractErrorClass } from './classifyError'

/** La cuenta no existe en testnet (sin fondear): no hay saldo que leer ni tx que firmar. */
export class AccountMissingError extends Error {
  constructor() {
    super('account not found')
    this.name = 'AccountMissingError'
  }
}

export const RESERVE_MARGIN = 20_000_000n // 2 XLM (CONTRACT-INTERFACE sec. 10.3)

export interface PurchaseArgs {
  buyer: string
  workId: bigint
  version: number
  price: bigint
  termsHash: Uint8Array
  /** Solo informativo (recibo MOCK en e2e); el puerto real no lo usa. */
  aiTrainingAllowed: boolean
}

export type WalletSign = (xdr: string) => Promise<SignResult>

export class SignFailure extends Error {
  readonly result: Extract<SignResult, { ok: false }>
  constructor(result: Extract<SignResult, { ok: false }>) {
    super(result.message)
    this.result = result
  }
}

export type SimOutcome =
  | { ok: true; fee: bigint; prepared: PreparedPurchase }
  | { ok: false; reason: 'contract'; cls: ContractErrorClass }
  | { ok: false; reason: 'account_missing' | 'rpc' }

export interface PreparedPurchase {
  /** Lanza SignFailure si la wallet cancela/falla/firma con otra cuenta. */
  sign(walletSign: WalletSign): Promise<SignedPurchase>
}
export interface SignedPurchase {
  hash: string
  /** Segundos Unix del limite de la tx (timeBounds.maxTime). */
  maxTime: number
}

export type SendOutcome = { status: 'PENDING' } | { status: 'ERROR'; code: string } | { status: 'TRY_AGAIN_LATER' } | { status: 'DUPLICATE' }

export interface TxStatus {
  status: 'NOT_FOUND' | 'SUCCESS' | 'FAILED'
  events?: readonly xdr.DiagnosticEvent[]
  latestLedgerCloseTime?: number
  /** Ledger en que se aplico la tx (solo con SUCCESS/FAILED). Aditivo. */
  ledger?: number
}

export interface PurchasePort {
  balance(addr: string): Promise<bigint>
  findLicense(workId: bigint, buyer: string, version: number): Promise<bigint | null>
  getLicense(id: bigint): Promise<License>
  simulatePurchase(args: PurchaseArgs): Promise<SimOutcome>
  /** Envia la tx firmada de `signed` (el mismo XDR firmado; reenviarlo es seguro). */
  send(signed: SignedPurchase): Promise<SendOutcome>
  getTransaction(hash: string): Promise<TxStatus>
}

export type SignedTx = Transaction

/** Firma una AssembledTransaction con la wallet. Lanza SignFailure; registra la tx firmada por hash para enviarla. */
export async function signAssembled(
  tx: { sign(o: { signTransaction: (x: string) => Promise<{ signedTxXdr: string; signerAddress?: string; error?: { code: number; message: string } }> }): Promise<void>; signed?: SignedTx; built?: { hash(): Uint8Array } },
  walletSign: WalletSign,
  signedByHash: Map<string, SignedTx>,
): Promise<SignedPurchase> {
  let failure: Extract<SignResult, { ok: false }> | null = null
  let signedXdr = ''
  try {
    await tx.sign({
      signTransaction: async (xdrStr: string) => {
        const r = await walletSign(xdrStr)
        if (r.ok) signedXdr = r.signedTxXdr
        if (r.ok) return { signedTxXdr: r.signedTxXdr, signerAddress: r.signerAddress }
        failure = r
        return { signedTxXdr: '', error: { code: r.kind === 'cancelled' ? -4 : -1, message: r.message } }
      },
    })
  } catch (e) {
    throw new SignFailure(failure ?? { ok: false, kind: 'wallet_error', message: e instanceof Error ? e.message : 'error' })
  }
  if (!tx.signed) throw new SignFailure({ ok: false, kind: 'wallet_error', message: 'empty signature' })
  const hash = bytesToHex(tx.signed.hash())
  // I3-SEC-04: las firmas no cambian el hash; si el del XDR devuelto por la wallet difiere del de la tx ensamblada y
  // simulada, la wallet devolvio otra transaccion: se aborta (wallet_error) y no se envia.
  {
    let same = false
    try {
      if (!tx.built) throw new Error('no built tx')
      const parsed = TransactionBuilder.fromXDR(signedXdr, TESTNET_PASSPHRASE) as Transaction
      same = bytesToHex(parsed.hash()) === bytesToHex(tx.built.hash()) && hash === bytesToHex(tx.built.hash())
    } catch {
      same = false
    }
    if (!same) throw new SignFailure({ ok: false, kind: 'wallet_error', message: 'signed transaction differs from the simulated one' })
  }
  signedByHash.set(hash, tx.signed)
  return { hash, maxTime: Number(tx.signed.timeBounds?.maxTime ?? 0) }
}

export async function rpcSend(server: rpc.Server, tx: SignedTx): Promise<SendOutcome> {
  const r = await server.sendTransaction(tx)
  if (r.status === 'PENDING') return { status: 'PENDING' }
  if (r.status === 'TRY_AGAIN_LATER') return { status: 'TRY_AGAIN_LATER' }
  if (r.status === 'DUPLICATE') return { status: 'DUPLICATE' }
  let code = 'unknown'
  try {
    code = String((r.errorResult?.result as unknown as { type?: string } | undefined)?.type ?? 'unknown')
  } catch {
    /* sin detalle */
  }
  return { status: 'ERROR', code }
}

export async function rpcGetTransaction(server: rpc.Server, hash: string): Promise<TxStatus> {
  const r = await server.getTransaction(hash)
  const status = r.status === 'SUCCESS' ? 'SUCCESS' : r.status === 'FAILED' ? 'FAILED' : 'NOT_FOUND'
  return {
    status,
    events: (r as { diagnosticEventsXdr?: xdr.DiagnosticEvent[] }).diagnosticEventsXdr,
    latestLedgerCloseTime: r.latestLedgerCloseTime,
    ledger: 'ledger' in r ? r.ledger : undefined,
  }
}

/** true solo si el RPC confirma que la cuenta no existe (`Account not found`). Cualquier otro error: false. */
export async function accountMissing(server: Pick<rpc.Server, 'getAccount'>, addr: string): Promise<boolean> {
  try {
    await server.getAccount(addr)
    return false
  } catch (e) {
    return /account not found|not found/i.test(e instanceof Error ? e.message : String(e))
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Puerto REAL (testnet, config validada)
// ---------------------------------------------------------------------------------------------------------------
export function createRealPort(): PurchasePort {
  const cfg = getValidatedConfig()
  const server = new rpc.Server(cfg.rpcUrl)
  const signedByHash = new Map<string, SignedTx>()

  return {
    async balance(addr) {
      const tx = new TransactionBuilder(new Account(addr, '0'), { fee: '100', networkPassphrase: TESTNET_PASSPHRASE })
        .addOperation(new Contract(cfg.sacId).call('balance', new Address(addr).toScVal()))
        .setTimeout(30)
        .build()
      const sim = await server.simulateTransaction(tx)
      if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
        // DEF-BAL-1: el SAC falla con Error(Contract, #6) si la cuenta no existe. Se confirma con getAccount
        // (fuente de verdad) y no solo por el codigo, que podria significar otra cosa.
        if (await accountMissing(server, addr)) throw new AccountMissingError()
        throw new Error('balance simulation failed')
      }
      return BigInt(scValToNative(sim.result.retval) as bigint | number | string)
    },
    async findLicense(workId, buyer, version) {
      const tx = await createLicenseRegistryClient().find_license({ work_id: workId, buyer, version })
      return tx.result
    },
    async getLicense(id) {
      const tx = await createLicenseRegistryClient().get_license({ license_id: id })
      return tx.result.unwrap()
    },
    async simulatePurchase(a) {
      let tx
      try {
        tx = await createLicenseRegistryClient({ publicKey: a.buyer }).purchase(
          {
            buyer: a.buyer,
            work_id: a.workId,
            terms_version: a.version,
            expected_price: a.price,
            expected_terms_hash: a.termsHash,
          },
          { timeoutInSeconds: 120 },
        )
      } catch (e) {
        return { ok: false, reason: /not found|account/i.test(e instanceof Error ? e.message : '') ? 'account_missing' : 'rpc' }
      }
      const sim = tx.simulation
      if (!sim) return { ok: false, reason: 'rpc' }
      if (rpc.Api.isSimulationError(sim)) {
        // Regla 10.3: decidir por emisor ANTES de leer tx.result / unwrapErr().
        return { ok: false, reason: 'contract', cls: classifyContractError(sim.events, cfg.sacId, cfg.contractId) }
      }
      if (rpc.Api.isSimulationRestore(sim) || !tx.built) return { ok: false, reason: 'rpc' }
      const fee = BigInt(tx.built.fee)
      return {
        ok: true,
        fee,
        prepared: {
          sign: (walletSign) => signAssembled(tx, walletSign, signedByHash),
        },
      }
    },
    async send(signed) {
      const tx = signedByHash.get(signed.hash)
      if (!tx) throw new Error('signed tx not found')
      return rpcSend(server, tx)
    },
    async getTransaction(hash) {
      return rpcGetTransaction(server, hash)
    },
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Puerto de PRUEBA (solo e2e): todo MOCK, nada sale a la red. Forma del seam en wallet/testSeam.ts (HmTestRpc).
// ---------------------------------------------------------------------------------------------------------------
export function createTestPort(): PurchasePort {
  let polls = 0
  let confirmedId: string | null = null
  let last: PurchaseArgs | null = null
  return {
    async balance() {
      if (testRpc().simulation === 'no_account') throw new AccountMissingError()
      return BigInt(testRpc().balance ?? '10000000000')
    },
    async findLicense() {
      const rp = testRpc()
      const id = confirmedId ?? rp.existingLicenseId ?? null
      return id === null ? null : BigInt(id)
    },
    async getLicense(id) {
      if (!last) throw new Error('mock license unavailable')
      // MOCK: licencia sintetica a partir de lo que el usuario acepto (solo e2e; nunca se presenta como real).
      return {
        ai_training_allowed: last.aiTrainingAllowed,
        buyer: last.buyer,
        buyer_seq: 0,
        consent_declared_at: 0n,
        id,
        ledger: 0,
        owner: last.buyer,
        price_paid: last.price,
        purchased_at: BigInt(Math.floor(Date.now() / 1000)),
        terms_hash: last.termsHash,
        terms_version: last.version,
        work_id: last.workId,
        work_seq: 0,
      }
    },
    async simulatePurchase(a) {
      last = a
      const sim = testRpc().simulation ?? 'ok'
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
            polls = 0
            return { hash: testRpc().hash ?? 'a'.repeat(64), maxTime: Math.floor(Date.now() / 1000) + 120 }
          },
        },
      }
    },
    async send() {
      const s = testRpc().send ?? 'PENDING'
      if (s === 'THROW') throw new Error('mock send failure')
      if (s.startsWith('ERROR:')) return { status: 'ERROR', code: s.slice(6) }
      if (s === 'TRY_AGAIN_LATER') return { status: 'TRY_AGAIN_LATER' }
      if (s === 'DUPLICATE') return { status: 'DUPLICATE' }
      return { status: 'PENDING' }
    },
    async getTransaction() {
      const rp = testRpc()
      const seq = rp.getTransaction ?? ['SUCCESS']
      const item = seq[Math.min(polls++, seq.length - 1)]
      const status = (typeof item === 'string' ? item : item.status) as TxStatus['status']
      const events = typeof item === 'object' && item.events ? decodeDiagnosticEvents(item.events) : undefined
      if (status === 'SUCCESS') confirmedId = rp.licenseId ?? '3'
      return { status, events, latestLedgerCloseTime: rp.latestLedgerCloseTime, ledger: status === 'SUCCESS' ? 0 : undefined } // MOCK: igual al ledger de la licencia mock
    },
  }
}

let port: PurchasePort | null = null
export function getPurchasePort(): PurchasePort {
  port ??= E2E ? createTestPort() : createRealPort()
  return port
}
