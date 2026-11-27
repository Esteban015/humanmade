// Lee (solo lectura) licencia y obra de testnet. Uso:
//   node read-license.mjs --license 1
//   node read-license.mjs --work 2 [--buyer G...]   (work + listing vigente + find_license opcional)
import {
  CONTRACT_ID, addr, assertTestnet, jsonStringify, parseArgs, readCall, requireAddress, u32, u64,
} from './lib/testnet.mjs'

const args = parseArgs(process.argv.slice(2))
if (!args.license && !args.work) {
  console.error('Uso: --license <id> | --work <id> [--buyer G...]')
  process.exit(2)
}
await assertTestnet()
const out = { contractId: CONTRACT_ID }
if (args.license) out.license = await readCall(CONTRACT_ID, 'get_license', [u64(args.license)])
if (args.work) {
  out.work = await readCall(CONTRACT_ID, 'get_work', [u64(args.work)])
  out.listing = await readCall(CONTRACT_ID, 'get_listing', [u64(args.work)])
  out.work_license_count = await readCall(CONTRACT_ID, 'work_license_count', [u64(args.work)])
  if (args.buyer && out.listing.value) {
    const version = out.listing.value.terms.version
    out.find_license = await readCall(CONTRACT_ID, 'find_license', [
      u64(args.work), addr(requireAddress('--buyer', args.buyer)), u32(version),
    ])
  }
}
console.log(jsonStringify(out))
