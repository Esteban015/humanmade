// Conciliacion de SOLO LECTURA de una compra hecha desde la UI (INC3-QA-01).
// Sin claves ni firmas. Dos pasos:
//
//  1) ANTES de comprar:
//     node reconcile-purchase.mjs snapshot --buyer G... --creator G... --work 2 --out before.json
//  2) DESPUES de comprar (hash de la tx que muestra la UI):
//     node reconcile-purchase.mjs reconcile --before before.json --tx <hash 64 hex minusculas>
//
// Oraculos (TC-82, TC-93): status SUCCESS; la fuente de la tx es el comprador y la operacion es
// purchase sobre el contrato; creator +price exacto; buyer -(price + fee_charged) exacto;
// get_license coincide (price_paid, work_id, buyer, ledger de la tx); el contador de licencias +1.
// Si entre ambos pasos hubo otras txs de esas cuentas, los deltas no cierran: se informa.
import fs from 'node:fs'
import { Address, TransactionBuilder, xdr } from '@stellar/stellar-sdk'
import {
  CONTRACT_ID, EXPLORER, PASSPHRASE, addr, assertTestnet, jsonStringify, parseArgs, readCall,
  requireAddress, server, u32, u64, xlmBalance,
} from './lib/testnet.mjs'

const [cmd] = process.argv.slice(2)
const args = parseArgs(process.argv.slice(3))
if (cmd !== 'snapshot' && cmd !== 'reconcile') {
  console.error('Subcomandos: snapshot | reconcile')
  process.exit(2)
}
await assertTestnet()

async function state({ buyer, creator, work }) {
  const listing = await readCall(CONTRACT_ID, 'get_listing', [u64(work)])
  if (listing.error) throw new Error(`get_listing(${work}) fallo: ${listing.error}`)
  const version = listing.value.terms.version
  const [bBal, cBal, count, found] = await Promise.all([
    xlmBalance(buyer),
    xlmBalance(creator),
    readCall(CONTRACT_ID, 'work_license_count', [u64(work)]),
    readCall(CONTRACT_ID, 'find_license', [u64(work), addr(buyer), u32(version)]),
  ])
  const latest = await server.getLatestLedger()
  return {
    takenAtLedger: latest.sequence,
    buyer,
    creator,
    work: String(work),
    version,
    price: String(listing.value.terms.price),
    buyerBalance: String(bBal),
    creatorBalance: String(cBal),
    workLicenseCount: Number(count.value),
    existingLicenseId: found.value === null || found.value === undefined ? null : String(found.value),
  }
}

const asBase64 = (v) => (typeof v === 'string' ? v : v.toXDR('base64'))

if (cmd === 'snapshot') {
  const buyer = requireAddress('--buyer', args.buyer)
  const creator = requireAddress('--creator', args.creator)
  if (!args.work || !args.out) {
    console.error('Uso: snapshot --buyer G... --creator G... --work N --out archivo.json')
    process.exit(2)
  }
  const snap = await state({ buyer, creator, work: args.work })
  fs.writeFileSync(args.out, jsonStringify(snap))
  console.log(jsonStringify(snap))
} else {
  if (!args.before || !args.tx || !/^[0-9a-f]{64}$/.test(args.tx)) {
    console.error('Uso: reconcile --before before.json --tx <hash 64 hex minusculas>')
    process.exit(2)
  }
  const before = JSON.parse(fs.readFileSync(args.before, 'utf8'))
  const checks = []
  const check = (name, ok, detail) => checks.push({ name, ok, detail })

  const tx = await server.getTransaction(args.tx)
  check('tx encontrada y SUCCESS', tx.status === 'SUCCESS', `status=${tx.status}`)
  let fee = null
  if (tx.status !== 'NOT_FOUND') {
    const res = typeof tx.resultXdr === 'string' ? xdr.TransactionResult.fromXDR(tx.resultXdr, 'base64') : tx.resultXdr
    fee = BigInt(res.feeCharged)
    const env = TransactionBuilder.fromXDR(asBase64(tx.envelopeXdr), PASSPHRASE)
    const inner = env.innerTransaction ?? env
    check('fuente de la tx == comprador', inner.source === before.buyer, `source=${inner.source}`)
    const fn = inner.operations?.[0]?.func?.invokeContract
    const fnName = fn ? String(fn.functionName) : null
    const contract = fn ? Address.fromScAddress(fn.contractAddress).toString() : null
    check(
      'operacion purchase sobre el contrato HumanMade',
      fnName === 'purchase' && contract === CONTRACT_ID,
      `fn=${fnName} contract=${contract}`,
    )
  }

  const after = await state({ buyer: before.buyer, creator: before.creator, work: before.work })
  const price = BigInt(before.price)
  const dCreator = BigInt(after.creatorBalance) - BigInt(before.creatorBalance)
  const dBuyer = BigInt(after.buyerBalance) - BigInt(before.buyerBalance)
  if (fee !== null) {
    check('creator +price exacto', dCreator === price, `delta=${dCreator} esperado=${price}`)
    check('buyer -(price + fee_charged) exacto', dBuyer === -(price + fee), `delta=${dBuyer} esperado=${-(price + fee)} fee=${fee}`)
  }
  check('licencia existe para (work, buyer, version)', after.existingLicenseId !== null, `license_id=${after.existingLicenseId}`)
  check('contador de licencias +1', after.workLicenseCount === before.workLicenseCount + 1, `${before.workLicenseCount} -> ${after.workLicenseCount}`)
  let license = null
  if (after.existingLicenseId !== null) {
    license = (await readCall(CONTRACT_ID, 'get_license', [u64(after.existingLicenseId)])).value ?? null
    if (license) {
      check('license.price_paid == price', BigInt(license.price_paid) === price, `price_paid=${license.price_paid}`)
      check('license.buyer == comprador', license.buyer === before.buyer, license.buyer)
      check('license.work_id == obra', String(license.work_id) === before.work, String(license.work_id))
      check('license.ledger == ledger de la tx', tx.ledger !== undefined && Number(license.ledger) === Number(tx.ledger), `license=${license.ledger} tx=${tx.ledger}`)
    }
  }
  const pass = checks.every((c) => c.ok)
  console.log(jsonStringify({
    veredicto: pass ? 'PASS' : 'FAIL',
    txHash: args.tx,
    explorer: `${EXPLORER}/tx/${args.tx}`,
    ledger: tx.ledger ?? null,
    feeCharged: fee === null ? null : String(fee),
    before: { buyer: before.buyerBalance, creator: before.creatorBalance },
    after: { buyer: after.buyerBalance, creator: after.creatorBalance },
    deltas: { buyer: String(dBuyer), creator: String(dCreator) },
    license,
    checks,
  }))
  process.exit(pass ? 0 : 1)
}
