// INC3-QA-05: verificacion de SOLO LECTURA de la compra manual real (obra 2, licencia 3).
// Sin claves, sin firmas, sin envio. La simulacion de purchase usa solo la direccion publica del comprador.
// Uso: node verify-manual-purchase.mjs
import { Account, Contract, TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr } from '@stellar/stellar-sdk'
import {
  CONTRACT_ID, EXPLORER, PASSPHRASE, SAC_ID, addr, assertTestnet, jsonStringify, readCall, server, u32, u64, xlmBalance,
} from './lib/testnet.mjs'

const HASH = '6039b79b18567a749dbe7568782d8078ea0f9b260244a03bc14f0889ce561937'
const BUYER = 'GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V'
const CREATOR = 'GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM'
const TERMS = '1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791'
const FROM = 5957934
const HORIZON = 'https://horizon-testnet.stellar.org'
await assertTestnet()
const out = {}

const tx = await server.getTransaction(HASH)
out.tx = { status: tx.status, ledger: tx.ledger, createdAt: tx.createdAt }
const res = xdr.TransactionResult.fromXDR(tx.resultXdr.toXDR ? tx.resultXdr.toXDR('base64') : tx.resultXdr, 'base64')
out.feeCharged = String(res.feeCharged)
const env = TransactionBuilder.fromXDR(typeof tx.envelopeXdr === 'string' ? tx.envelopeXdr : tx.envelopeXdr.toXDR('base64'), PASSPHRASE)
out.source = (env.innerTransaction ?? env).source
out.declaredFee = (env.innerTransaction ?? env).fee

// Eventos del ledger de la tx (contrato HM y SAC)
const ev = await server.getEvents({
  startLedger: tx.ledger, endLedger: tx.ledger + 1,
  filters: [{ type: 'contract', contractIds: [CONTRACT_ID, SAC_ID] }], limit: 100,
})
out.events = ev.events.filter((e) => e.txHash === HASH).map((e) => ({
  contract: e.contractId?.toString(), type: e.type, ok: e.inSuccessfulContractCall,
  topics: e.topic.map((t) => scValToNative(t)), value: scValToNative(e.value),
}))

// Estado del contrato
out.license = (await readCall(CONTRACT_ID, 'get_license', [u64(3)])).value
out.terms = (await readCall(CONTRACT_ID, 'get_terms', [u64(2), u32(1)])).value
out.work = (await readCall(CONTRACT_ID, 'get_work', [u64(2)])).value
out.find_license = (await readCall(CONTRACT_ID, 'find_license', [u64(2), addr(BUYER), u32(1)])).value
out.find_license_creator = (await readCall(CONTRACT_ID, 'find_license', [u64(2), addr(CREATOR), u32(1)])).value
out.balances = { buyer: String(await xlmBalance(BUYER)), creator: String(await xlmBalance(CREATOR)) }

// Simulacion (NO firma, NO envia) de purchase duplicado por el comprador y de auto-compra por el creador
async function simPurchase(who, workId = 2) {
  const hashBytes = xdr.ScVal.scvBytes(Buffer.from(TERMS, 'hex'))
  const t = new TransactionBuilder(new Account(who, '0'), { fee: '100', networkPassphrase: PASSPHRASE })
    .addOperation(new Contract(CONTRACT_ID).call('purchase', addr(who), u64(workId), u32(1),
      nativeToScVal(100000000n, { type: 'i128' }), hashBytes))
    .setTimeout(30).build()
  const sim = await server.simulateTransaction(t)
  if (rpc.Api.isSimulationError(sim)) return { simulationError: sim.error }
  return { unexpectedlyOk: true }
}
out.simDuplicatePurchase = await simPurchase(BUYER)
out.simSelfPurchaseCreator = await simPurchase(CREATOR)

// Otras operaciones de las cuentas entre el ledger previo y el actual (Horizon testnet, lectura)
async function ops(acct) {
  const r = await fetch(`${HORIZON}/accounts/${acct}/transactions?order=desc&limit=30&include_failed=true`)
  const j = await r.json()
  return j._embedded.records.filter((x) => x.ledger >= FROM - 5).map((x) => ({
    hash: x.hash, ledger: x.ledger, at: x.created_at, ok: x.successful, source: x.source_account, fee: x.fee_charged, ops: x.operation_count,
  }))
}
out.buyerTxsSinceSnapshot = await ops(BUYER)
out.creatorTxsSinceSnapshot = await ops(CREATOR)
out.explorer = `${EXPLORER}/tx/${HASH}`
console.log(jsonStringify(out))
