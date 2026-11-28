// INC3-QA-08: lectura final de SOLO LECTURA tras B-19 (B sobre la obra 3). Sin claves, sin firmas, sin envio.
// Uso: node verify-b19-final.mjs > ../../docs/qa/evidence/inc3-b19-after.json
import { CONTRACT_ID, assertTestnet, jsonStringify, readCall, server, addr, u32, u64, xlmBalance } from './lib/testnet.mjs'

const B = 'GAEFL5HPICMNGLQ5JHDI3QW4JY7VNTM3G34KPJ2EADXQVXCWW7WXAO6D'
const CREATE_TX = '162b088c0bf7b48df06db7cec5331d6cb4a68ef20e2c8f260b5f779a58b9523c'
const HORIZON = 'https://horizon-testnet.stellar.org'
await assertTestnet()
const out = { buyer: B, contract: CONTRACT_ID }
out.takenAtLedger = (await server.getLatestLedger()).sequence
out.buyerBalance = String(await xlmBalance(B))
const acc = await (await fetch(`${HORIZON}/accounts/${B}`)).json()
out.buyerSequence = acc.sequence
const txs = (await (await fetch(`${HORIZON}/accounts/${B}/transactions?order=asc&limit=50&include_failed=true`)).json())._embedded.records
out.buyerTxs = txs.map((t) => ({ hash: t.hash, ledger: t.ledger, ok: t.successful, ops: t.operation_count }))
const ops = (await (await fetch(`${HORIZON}/accounts/${B}/operations?order=asc&limit=50&include_failed=true`)).json())._embedded.records
out.buyerOps = ops.map((o) => ({ type: o.type, tx: o.transaction_hash }))
out.onlyCreateAccount = txs.length === 1 && txs[0].hash === CREATE_TX && ops.length === 1 && ops[0].type === 'create_account'
for (const w of [3, 2]) {
  out[`work${w}`] = {
    findLicenseB: (await readCall(CONTRACT_ID, 'find_license', [u64(w), addr(B), u32(1)])).value ?? null,
    workLicenseCount: (await readCall(CONTRACT_ID, 'work_license_count', [u64(w)])).value,
    price: (await readCall(CONTRACT_ID, 'get_listing', [u64(w)])).value,
  }
}
console.log(jsonStringify(out))
