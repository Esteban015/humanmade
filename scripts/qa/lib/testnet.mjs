// Utilidades de SOLO LECTURA contra Stellar testnet (INC3-QA-01).
// Sin claves, sin firmas, sin envio de transacciones. La red y el contrato estan fijos:
// no se aceptan RPC, passphrase ni contrato desde argumentos o entorno.
import {
  Account, Address, Contract, StrKey, TransactionBuilder, rpc, scValToNative, xdr,
} from '@stellar/stellar-sdk'

export const RPC_URL = 'https://soroban-testnet.stellar.org/'
export const PASSPHRASE = 'Test SDF Network ; September 2015'
export const CONTRACT_ID = 'CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV'
export const SAC_ID = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC'
export const EXPLORER = 'https://stellar.expert/explorer/testnet'
// Cuenta nula usada solo para simular lecturas (no existe, no firma).
const NULL_ACCOUNT = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF'

export const server = new rpc.Server(RPC_URL, { allowHttp: false })

export async function assertTestnet() {
  const net = await server.getNetwork()
  if (net.passphrase !== PASSPHRASE) throw new Error(`RPC no es testnet: ${net.passphrase}`)
  return net
}

export function jsonStringify(value) {
  return JSON.stringify(
    value,
    (_k, v) => (typeof v === 'bigint' ? v.toString() : v instanceof Uint8Array ? Buffer.from(v).toString('hex') : v),
    2,
  )
}

/** Simula una funcion de solo lectura y devuelve {value} o {error}. */
export async function readCall(contractId, method, args = []) {
  const tx = new TransactionBuilder(new Account(NULL_ACCOUNT, '0'), { fee: '100', networkPassphrase: PASSPHRASE })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build()
  const sim = await server.simulateTransaction(tx)
  if (rpc.Api.isSimulationError(sim)) return { error: sim.error }
  if (!sim.result) return { error: 'simulacion sin resultado' }
  return { value: scValToNative(sim.result.retval), latestLedger: sim.latestLedger }
}

export const u64 = (n) => xdr.ScVal.scvU64(xdr.Uint64.fromString(String(n)))
export const u32 = (n) => xdr.ScVal.scvU32(Number(n))
export const addr = (g) => new Address(g).toScVal()

export function requireAddress(label, value) {
  if (!value || !StrKey.isValidEd25519PublicKey(value)) {
    throw new Error(`${label} debe ser una direccion G... valida (publica)`)
  }
  return value
}

/** Balance XLM (stroops) via el SAC nativo: coincide con el balance de la cuenta. */
export async function xlmBalance(g) {
  const r = await readCall(SAC_ID, 'balance', [addr(g)])
  if (r.error) throw new Error(`balance(${g}) fallo: ${r.error}`)
  return BigInt(r.value)
}

export function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const key = a.slice(2)
      const next = argv[i + 1]
      if (next === undefined || next.startsWith('--')) out[key] = true
      else { out[key] = next; i++ }
    } else out._.push(a)
  }
  return out
}
