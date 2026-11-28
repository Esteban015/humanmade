// Lectura (solo simulacion/Horizon testnet, sin firmar ni enviar) del estado previo a una compra.
// Uso: node support/read-work-state.mjs <workId> <outFile>
import { rpc, Contract, TransactionBuilder, Account, Networks, scValToNative, nativeToScVal } from '@stellar/stellar-sdk'
import { writeFileSync } from 'node:fs'
const CONTRACT = 'CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV'
const A = 'GA5J4MMCLNZMWHQ44YOWO5UK34T3G4VTRWBXILIHTU6CFSL2HCLVUE5Z'
const HOLDER = 'GDHXX235Z2MFNYQJ7ALZNFS4JQPCXZWIJBVXZWUBMAKUFPCAR7ENDG3V'
const [workId, out] = [BigInt(process.argv[2] ?? '3'), process.argv[3]]
const server = new rpc.Server('https://soroban-testnet.stellar.org')
const bal = async (g) => {
  const r = await fetch(`https://horizon-testnet.stellar.org/accounts/${g}`)
  if (!r.ok) return { error: r.status }
  const j = await r.json()
  return { native: j.balances.find((b) => b.asset_type === 'native')?.balance, sequence: j.sequence }
}
const tx = new TransactionBuilder(new Account(A, '0'), { fee: '100', networkPassphrase: Networks.TESTNET })
  .addOperation(new Contract(CONTRACT).call('get_listing', nativeToScVal(workId, { type: 'u64' }))).setTimeout(30).build()
const sim = await server.simulateTransaction(tx)
const listing = rpc.Api.isSimulationSuccess(sim) ? JSON.parse(JSON.stringify(scValToNative(sim.result.retval), (k, v) => (typeof v === 'bigint' ? v.toString() : v))) : { simError: sim.error }
const latest = await server.getLatestLedger()
const data = { capturedAtUtc: new Date().toISOString(), network: 'testnet', readOnly: true, contract: CONTRACT, latestLedger: latest.sequence, workId: workId.toString(),
  listing, buyerA: { address: A, ...(await bal(A)) }, holder: { address: HOLDER, ...(await bal(HOLDER)) } }
const s = JSON.stringify(data, null, 2)
if (out) writeFileSync(out, s + '\n'); console.log(s)
