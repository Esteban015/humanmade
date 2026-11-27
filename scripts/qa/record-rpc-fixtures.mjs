// Graba (SOLO LECTURA) respuestas REALES de simulateTransaction de testnet como fixtures para los
// E2E [MOCK] (INC3-QA-01). Sin claves, sin firmas, sin sendTransaction: las simulaciones no escriben
// ni cuestan fee. Salida: e2e/fixtures/sim-*.json (datos publicos de testnet).
//
//   node record-rpc-fixtures.mjs
//
// Los E2E reproducen estas respuestas con page.route; asi la simulacion y sus diagnostic events
// (incluido el #10 emitido por el SAC) son los de la red, no inventados.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Account, Contract, TransactionBuilder, nativeToScVal, rpc, xdr } from '@stellar/stellar-sdk'
import { CONTRACT_ID, PASSPHRASE, RPC_URL, addr, assertTestnet, jsonStringify, server, u32, u64 } from './lib/testnet.mjs'

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'e2e', 'fixtures')
fs.mkdirSync(outDir, { recursive: true })

const ACCOUNTS = {
  creator: 'GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM',
  buyer: 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E',
  pauper: 'GBKF5EX3HMTKYGRLFZCPVQPR3FRV4QKOP4FC5HTVLD6JK5H6SDUS4RU4',
}
const WORK2_HASH = '1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791'
const i128 = (n) => nativeToScVal(BigInt(n), { type: 'i128' })
const bytes32 = (hex) => xdr.ScVal.scvBytes(Buffer.from(hex, 'hex'))

function purchaseArgs({ buyer, work = 2, version = 1, price = 100000000, hash = WORK2_HASH }) {
  return [addr(buyer), u64(work), u32(version), i128(price), bytes32(hash)]
}

const cases = [
  { name: 'purchase-ok', source: ACCOUNTS.buyer, args: purchaseArgs({ buyer: ACCOUNTS.buyer }) },
  { name: 'purchase-insufficient-sac', source: ACCOUNTS.pauper, args: purchaseArgs({ buyer: ACCOUNTS.pauper }) },
  { name: 'purchase-version-mismatch', source: ACCOUNTS.buyer, args: purchaseArgs({ buyer: ACCOUNTS.buyer, version: 2 }) },
  { name: 'purchase-price-mismatch', source: ACCOUNTS.buyer, args: purchaseArgs({ buyer: ACCOUNTS.buyer, price: 100000001 }) },
  { name: 'purchase-hash-mismatch', source: ACCOUNTS.buyer, args: purchaseArgs({ buyer: ACCOUNTS.buyer, hash: 'ff'.repeat(32) }) },
  { name: 'purchase-self', source: ACCOUNTS.creator, args: purchaseArgs({ buyer: ACCOUNTS.creator }) },
]

await assertTestnet()
const summary = []
for (const c of cases) {
  const acc = await server.getAccount(c.source)
  const tx = new TransactionBuilder(new Account(c.source, acc.sequenceNumber()), { fee: '100', networkPassphrase: PASSPHRASE })
    .addOperation(new Contract(CONTRACT_ID).call('purchase', ...c.args))
    .setTimeout(300)
    .build()
  const res = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'simulateTransaction', params: { transaction: tx.toXDR() } }),
  })
  const body = await res.json()
  const result = body.result
  const failed = result && typeof result.error === 'string'
  const fixture = {
    _meta: {
      name: c.name,
      recordedFrom: 'simulateTransaction real de testnet (solo lectura, sin firma ni envio)',
      contractId: CONTRACT_ID,
      source: c.source,
      latestLedger: result?.latestLedger,
      failed,
    },
    result,
  }
  fs.writeFileSync(path.join(outDir, `sim-${c.name}.json`), jsonStringify(fixture))
  summary.push({
    name: c.name,
    failed,
    error: failed ? result.error.split('\n')[0].slice(0, 90) : null,
    events: result?.events?.length ?? 0,
    hasTransactionData: Boolean(result?.transactionData),
    isSimulationError: rpc.Api.isSimulationError(result ?? {}),
  })
}
console.log(jsonStringify(summary))
