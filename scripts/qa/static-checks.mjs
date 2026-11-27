// Chequeos estaticos de SOLO LECTURA sobre `app/` (INC3-QA-01). Sin red, sin claves.
//   node static-checks.mjs [--require-dist]
// Cubre: SEC-05 (sin HTML inyectado), C8 (sin secretos), C1/C2/C4 (dependencia de wallet),
// seam de wallet ausente del build de produccion (plan §2) y patron de clave secreta Stellar.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const app = path.join(root, 'app')
const requireDist = process.argv.includes('--require-dist')

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.vite') continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}
const text = (f) => fs.readFileSync(f, 'utf8')
const rel = (f) => path.relative(root, f).replaceAll('\\', '/')
const srcFiles = walk(path.join(app, 'src')).filter((f) => /\.(ts|tsx|js|jsx|css|html)$/.test(f))
const handWritten = srcFiles.filter((f) => !rel(f).startsWith('app/src/contract/src/')) // bindings generados aparte
const results = []
const check = (name, ok, detail = '') => results.push({ name, ok, detail })

function hits(files, re) {
  const out = []
  for (const f of files) text(f).split('\n').forEach((l, i) => { if (re.test(l)) out.push(`${rel(f)}:${i + 1}`) })
  return out
}

// Excluye los propios tests de la app (pueden nombrar los patrones para prohibirlos).
const nonTest = handWritten.filter((f) => !/\.test\.(ts|tsx)$/.test(f))

let h = hits(nonTest, /dangerouslySetInnerHTML|\.innerHTML|insertAdjacentHTML|outerHTML\s*=/)
check('SEC-05: sin dangerouslySetInnerHTML/innerHTML/insertAdjacentHTML en app/src', h.length === 0, h.join(', '))

h = hits(nonTest, /fromSecret|basicNodeSigner|Keypair\.random|secretKey|seed\s*phrase|mnemonic/i)
check('C8: sin fromSecret/basicNodeSigner/secretKey/mnemonic en app/src', h.length === 0, h.join(', '))

const secretRe = /\bS[A-Z2-7]{55}\b/
const secretScan = [...srcFiles, ...walk(app).filter((f) => /(^|[\\/])\.env[^\\/]*$/.test(f) && !f.includes('node_modules'))]
h = secretScan.filter((f) => secretRe.test(text(f))).map(rel)
check('C8: ninguna clave secreta Stellar (S...) en app/src ni .env*', h.length === 0, h.join(', '))

const envFiles = fs.readdirSync(app).filter((n) => n.startsWith('.env') && n !== '.env.example')
check('Solo existe app/.env.example (versionable); ningun .env real en app/ del repo', envFiles.length === 0, envFiles.join(', '))

const pkg = JSON.parse(text(path.join(app, 'package.json')))
const deps = { ...pkg.dependencies, ...pkg.devDependencies }
check('C1: @creit.tech/stellar-wallets-kit ausente de app/package.json', !('@creit.tech/stellar-wallets-kit' in deps))
check('C2: @stellar/freighter-api fijada en 6.0.1 exacta', deps['@stellar/freighter-api'] === '6.0.1', `valor=${deps['@stellar/freighter-api']}`)
h = hits(nonTest, /wallets-kit|walletconnect|@reown|coinbase|creit\.tech/i)
check('C1/C4: sin referencias a kit multi-wallet/WalletConnect/Reown/Coinbase en app/src', h.length === 0, h.join(', '))

const dist = path.join(app, 'dist')
if (fs.existsSync(dist)) {
  const distFiles = walk(dist).filter((f) => /\.(js|css|html|map)$/.test(f))
  h = distFiles.filter((f) => text(f).includes('__HM_TEST_WALLET__')).map(rel)
  check('Seam: dist/ no contiene __HM_TEST_WALLET__ (solo valido si dist se construyo en modo produccion)', h.length === 0, h.join(', '))
  h = distFiles.filter((f) => /walletconnect|reown|coinbase|creit|wallets-kit/i.test(text(f))).map(rel)
  check('C4: dist/ sin walletconnect/reown/coinbase/creit/wallets-kit', h.length === 0, h.join(', '))
  h = distFiles.filter((f) => secretRe.test(text(f))).map(rel)
  check('C8: dist/ sin patron de clave secreta Stellar', h.length === 0, h.join(', '))
} else {
  check('dist/ presente para verificar el bundle (--require-dist)', !requireDist, 'dist/ no existe: construir con `npm --prefix app run build` (modo produccion)')
}

let bad = 0
for (const r of results) {
  if (!r.ok) bad++
  console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ` -> ${r.detail}` : ''}`)
}
console.log(bad ? `\nRESULTADO: FAIL (${bad} de ${results.length})` : `\nRESULTADO: PASS (${results.length} de ${results.length})`)
process.exit(bad ? 1 : 0)
