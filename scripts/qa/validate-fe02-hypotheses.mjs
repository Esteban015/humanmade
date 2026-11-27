// [REAL-AUTO] Validacion de SOLO LECTURA contra testnet de las hipotesis de FE-02 (INC3-QA-02).
// Sin claves, sin firmas, sin sendTransaction (QA-D-01). Solo simulateTransaction / getAccount / getTransaction.
//
//   node validate-fe02-hypotheses.mjs
//
// (a) simulacion de balance(id) del SAC con new Account(addr,'0') como source (buyer demo y G inexistente);
// (b) simulacion real de purchase de la obra 2 (v1, 10 XLM) con el buyer como source: OK + fee estimado;
// (c) forma real de diagnosticEventsXdr en getTransaction de una tx FAILED del Inc 2 (1b).
import { createHash } from 'node:crypto'
import { Account, Contract, StrKey, TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr } from '@stellar/stellar-sdk'
import { CONTRACT_ID, PASSPHRASE, RPC_URL, SAC_ID, addr, assertTestnet, jsonStringify, server, u32, u64 } from './lib/testnet.mjs'

const BUYER = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'
const WORK2_HASH = '1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791'
const FAILED_1B = 'fde8e5aab70c9d7a5b3862b9611e6c5195ac37e613df11c7dea795a1e62141d5'
// G valida (checksum correcto) derivada de un hash fijo: no hay clave privada conocida ni se firma nada.
const GHOST = StrKey.encodeEd25519PublicKey(createHash('sha256').update('humanmade-qa-ghost-account').digest())

const out = { network: null, a: {}, b: {}, c: {} }
const net = await assertTestnet()
out.network = { passphrase: net.passphrase, protocolVersion: net.protocolVersion }

// ---------- (a) balance(id) del SAC ----------
async function sacBalance(label, g) {
  const tx = new TransactionBuilder(new Account(g, '0'), { fee: '100', networkPassphrase: PASSPHRASE })
    .addOperation(new Contract(SAC_ID).call('balance', addr(g)))
    .setTimeout(30)
    .build()
  const sim = await server.simulateTransaction(tx)
  const r = { label, account: g }
  if (rpc.Api.isSimulationSuccess(sim) && sim.result) {
    r.ok = true
    r.balanceStroops = String(scValToNative(sim.result.retval))
    r.retvalType = sim.result.retval.type
  } else if (rpc.Api.isSimulationError(sim)) {
    r.ok = false
    r.error = sim.error
  } else r.ok = false
  r.simKeys = Object.keys(sim)
  return r
}
out.a.buyer = await sacBalance('buyer demo', BUYER)
out.a.ghost = await sacBalance('cuenta G inexistente (aleatoria, descartada)', GHOST)
try {
  await server.getAccount(GHOST)
  out.a.ghost.accountExists = true
} catch (e) {
  out.a.ghost.accountExists = false
  out.a.ghost.getAccountError = String(e.message ?? e).slice(0, 120)
}

// ---------- (b) simulacion real de purchase (obra 2) ----------
const acc = await server.getAccount(BUYER)
const i128 = (n) => nativeToScVal(BigInt(n), { type: 'i128' })
const ptx = new TransactionBuilder(new Account(BUYER, acc.sequenceNumber()), { fee: '100', networkPassphrase: PASSPHRASE })
  .addOperation(new Contract(CONTRACT_ID).call('purchase', addr(BUYER), u64(2), u32(1), i128(100000000), xdr.ScVal.scvBytes(Buffer.from(WORK2_HASH, 'hex'))))
  .setTimeout(120)
  .build()
const psim = await server.simulateTransaction(ptx)
out.b.simKeys = Object.keys(psim)
out.b.isSuccess = rpc.Api.isSimulationSuccess(psim)
out.b.isError = rpc.Api.isSimulationError(psim)
out.b.isRestore = rpc.Api.isSimulationRestore(psim)
if (out.b.isSuccess) {
  out.b.retval = String(scValToNative(psim.result.retval)) // license_id que se asignaria (NO se envia)
  out.b.minResourceFee = String(psim.minResourceFee)
  const assembled = rpc.assembleTransaction(ptx, psim).build()
  out.b.assembledFeeStroops = assembled.fee
  out.b.assembledFeeXlm = (Number(assembled.fee) / 1e7).toFixed(7)
  out.b.authEntries = psim.result.auth.length
  out.b.diagnosticEventsInSim = (psim.events ?? []).length
} else out.b.error = psim.error
out.b.sent = false

// ---------- (c) getTransaction de una tx FAILED del Inc 2 ----------
const raw = await (await fetch(RPC_URL, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTransaction', params: { hash: FAILED_1B } }),
})).json()
out.c.hash = FAILED_1B
out.c.rawKeys = raw.result ? Object.keys(raw.result) : null
out.c.rawStatus = raw.result?.status ?? raw.error
out.c.rawHasDiagnosticEventsXdr = Array.isArray(raw.result?.diagnosticEventsXdr)
out.c.rawDiagnosticEventsCount = raw.result?.diagnosticEventsXdr?.length ?? null
out.c.rawHasEvents = raw.result?.events !== undefined
const sdk = await server.getTransaction(FAILED_1B)
out.c.sdkStatus = sdk.status
out.c.sdkKeys = Object.keys(sdk)
const de = sdk.diagnosticEventsXdr
out.c.sdkDiagnosticEventsXdrIsArray = Array.isArray(de)
out.c.sdkDiagnosticEventsCount = Array.isArray(de) ? de.length : null
if (Array.isArray(de) && de.length > 0) {
  out.c.sdkElementIsDiagnosticEvent = de[0] instanceof xdr.DiagnosticEvent
  out.c.firstErrorEvent = null
  for (const e of de) {
    const ev = e.event
    const topics = ev.body.v0.topics
    if (topics[0].type === 'scvSymbol' && scValToNative(topics[0]) === 'error') {
      const t1 = topics[1]
      out.c.firstErrorEvent = {
        type: ev.type.name,
        contractId: ev.contractId ? StrKey.encodeContract(ev.contractId.value) : null,
        topic1: t1?.type,
        errorType: t1?.type === 'scvError' ? t1.error.type : null,
        contractCode: t1?.type === 'scvError' && t1.error.type === 'sceContract' ? t1.error.contractCode : null,
      }
      break
    }
  }
}
out.c.resultXdrPresent = Boolean(sdk.resultXdr)
try { if (sdk.resultXdr) out.c.resultCode = JSON.stringify(Object.keys(sdk.resultXdr)) + ' ' + String(sdk.resultXdr.result.type ?? sdk.resultXdr.result.switch?.().name) } catch (e) { out.c.resultCode = 'no-legible: ' + e.message }
out.c.latestLedgerCloseTime = sdk.latestLedgerCloseTime

console.log(jsonStringify(out))
