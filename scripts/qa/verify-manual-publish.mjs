// INC3-QA-06: verificacion de SOLO LECTURA de la publicacion manual real de la obra 3.
// Sin claves, sin firmas, sin envio. Uso: node verify-manual-publish.mjs
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Address, TransactionBuilder, scValToNative, xdr } from '@stellar/stellar-sdk'
import {
  CONTRACT_ID, EXPLORER, PASSPHRASE, SAC_ID, addr, assertTestnet, jsonStringify, readCall, server, u32, u64, xlmBalance,
} from './lib/testnet.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const OWNER = 'GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V'
const TXS = {
  register: '5f1e92b707cc986e24c0bd9acb2a56590ec27c12b4559dd58e5b48029ea31630',
  consent: '7f942abd73358de3e0b46d4160492bd37d1fe3b9101a4734be34d699a491832e',
  publish: 'c3934c60aea725e2bd1d7496e05019b3b9f08b41d82934ccff1cdba0999c5a4b',
}
const TERMS_HASH = '9cf50f3d8f3712a28c09ae151c6d1b28346f27bb9536fa680c1818c0a89505d6'
const TEMPLATE = '1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078'
const START = 99897248629n
const FROM_LEDGER = 5958001
const HORIZON = 'https://horizon-testnet.stellar.org'
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex')
await assertTestnet()
const out = { txs: {} }

for (const [name, hash] of Object.entries(TXS)) {
  const tx = await server.getTransaction(hash)
  const b64 = (x) => (typeof x === 'string' ? x : x.toXDR('base64'))
  const res = xdr.TransactionResult.fromXDR(b64(tx.resultXdr), 'base64')
  const env = TransactionBuilder.fromXDR(b64(tx.envelopeXdr), PASSPHRASE)
  const inner = env.innerTransaction ?? env
  const op = inner.operations[0]
  const fn = op.func?.invokeContract ?? null
  const ev = await server.getEvents({
    startLedger: tx.ledger, endLedger: tx.ledger + 1,
    filters: [{ type: 'contract', contractIds: [CONTRACT_ID] }], limit: 100,
  })
  out.txs[name] = {
    hash, status: tx.status, ledger: tx.ledger, createdAt: tx.createdAt, feeCharged: String(res.feeCharged),
    source: inner.source, nOps: inner.operations.length,
    contract: fn ? Address.fromScAddress(fn.contractAddress).toString() : null,
    function: fn ? fn.functionName.toString() : null,
    args: fn ? fn.args.map((a) => scValToNative(a)) : null,
    events: ev.events.filter((e) => e.txHash === hash).map((e) => ({
      contract: e.contractId?.toString(), ok: e.inSuccessfulContractCall,
      topics: e.topic.map((t) => scValToNative(t)), value: scValToNative(e.value),
    })),
    explorer: `${EXPLORER}/tx/${hash}`,
  }
}

const work = (await readCall(CONTRACT_ID, 'get_work', [u64(3)])).value
const terms = (await readCall(CONTRACT_ID, 'get_terms', [u64(3), u32(1)])).value
out.work = work; out.terms = terms
out.listing = (await readCall(CONTRACT_ID, 'get_listing', [u64(3)]))
out.licenseCount = (await readCall(CONTRACT_ID, 'work_license_count', [u64(3)])).value
out.payment_token = (await readCall(CONTRACT_ID, 'payment_token', [])).value

// Plantilla y JSON canonico
const tplFile = path.join(root, 'app/public/terms/hm-license-template-1.md')
const tplSha = sha(fs.readFileSync(tplFile))
const hex = (v) => Buffer.from(v).toString('hex')
const o = {
  schema: 'humanmade.terms/1', template_sha256: TEMPLATE, contract_id: CONTRACT_ID, work_id: String(work.id ?? 3),
  content_hash: hex(work.content_hash), owner: String(work.owner), version: Number(terms.version),
  price_stroops: String(terms.price), payment_asset: SAC_ID, ai_training_allowed: Boolean(terms.ai_training_allowed),
}
const json = JSON.stringify(Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])))
out.templateSha = tplSha
out.canonicalJson = json
out.canonicalSha = sha(Buffer.from(json, 'utf8'))
out.onchainTermsHash = hex(terms.terms_hash)
out.checks = {
  templateOk: tplSha === TEMPLATE, canonicalEqualsOnchain: out.canonicalSha === out.onchainTermsHash,
  onchainEqualsReported: out.onchainTermsHash === TERMS_HASH,
}

// Fees y conciliacion
out.balance = String(await xlmBalance(OWNER))
const sum = Object.values(out.txs).reduce((s, t) => s + BigInt(t.feeCharged), 0n)
out.reconcile = { start: String(START), sumFee: String(sum), expected: String(START - sum), actual: out.balance, ok: String(START - sum) === out.balance }
const r = await fetch(`${HORIZON}/accounts/${OWNER}/transactions?order=desc&limit=50&include_failed=true`)
const j = await r.json()
out.txsAfterSnapshot = j._embedded.records.filter((x) => x.ledger >= FROM_LEDGER).map((x) => ({
  hash: x.hash, ledger: x.ledger, at: x.created_at, ok: x.successful, source: x.source_account, fee: x.fee_charged, ops: x.operation_count,
}))
console.log(jsonStringify(out))
