// Escaneo basico de secretos sobre archivos versionados (INC4B-CI-01). Solo lectura, sin red, sin dependencias.
//   node scripts/qa/secret-scan.mjs [--self-test]
// Nunca imprime el valor completo: solo archivo:linea, regla y una version enmascarada (primeros 4 caracteres + longitud).
// Sale con codigo 1 si hay hallazgos.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

const RULES = [
  { id: 'stellar-secret-key', re: /\bS[A-Z2-7]{55}\b/ },
  { id: 'pem-private-key', re: /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/ },
  { id: 'github-token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/ },
  { id: 'anthropic-key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}/ },
  { id: 'openai-key', re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{40,}/ },
  { id: 'aws-access-key-id', re: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/ },
  { id: 'google-api-key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: 'slack-token', re: /\bxox[abposr]-[A-Za-z0-9-]{10,}/ },
  { id: 'vercel-token', re: /\b(?:vercel|VERCEL)[_-]?(?:token|TOKEN)\s*[:=]\s*["']?[A-Za-z0-9]{24,}/ },
]

// Archivos que por diseno contienen los patrones de deteccion (no valores reales).
const EXCLUDE = [
  /^\.claude\/hooks\//,
  /^scripts\/qa\/secret-scan\.mjs$/,
  /^docs\/security\//,
]
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip|wasm|avif|mp4|webm)$/i
const LOCKS = /(^|\/)(package-lock\.json|Cargo\.lock)$/ // hashes de integridad: ruido, no secretos

const mask = (s) => `${s.slice(0, 4)}...[${s.length} chars]`

export function scanText(text, file = '<mem>') {
  const found = []
  text.split('\n').forEach((line, i) => {
    for (const r of RULES) {
      const m = line.match(r.re)
      if (m) found.push({ file, line: i + 1, rule: r.id, sample: mask(m[0]) })
    }
  })
  return found
}

function selfTest() {
  const fakeStellar = 'S' + 'A'.repeat(55)
  const fakeGh = 'ghp' + '_' + 'a'.repeat(36)
  const fakeAws = 'AK' + 'IA' + 'A'.repeat(16)
  const fakePem = '-----BEGIN ' + 'PRIVATE KEY-----'
  const ok = [fakeStellar, fakeGh, fakeAws, fakePem].every((s) => scanText(s).length === 1) && scanText('texto normal GABC').length === 0
  console.log(`self-test: ${ok ? 'OK' : 'FAIL'}`)
  process.exit(ok ? 0 : 1)
}

if (process.argv.includes('--self-test')) selfTest()

const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  .split('\0')
  .filter(Boolean)
  .filter((f) => !EXCLUDE.some((x) => x.test(f)) && !BINARY.test(f) && !LOCKS.test(f))

let scanned = 0
const findings = []
for (const f of files) {
  const abs = path.join(root, f)
  if (!fs.existsSync(abs)) continue // versionado pero borrado en el working tree
  const buf = fs.readFileSync(abs)
  if (buf.includes(0)) continue // binario
  scanned++
  findings.push(...scanText(buf.toString('utf8'), f))
}

for (const x of findings) console.log(`FOUND ${x.file}:${x.line} [${x.rule}] ${x.sample}`)
console.log(`secret-scan: ${scanned} archivos escaneados, ${findings.length} hallazgos`)
process.exit(findings.length ? 1 : 0)
