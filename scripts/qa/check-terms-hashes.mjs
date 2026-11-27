// Verifica (solo lectura de archivos locales) que las plantillas servidas por la app mantengan
// su SHA-256 normativo (INC3-INTEGRATION-GUIDE §14.1). Detecta conversion LF -> CRLF.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const expected = {
  'app/public/terms/hm-license-template-demo.md': 'cf30a3ff9c2405f8234e7cc36571dd2ed4eec5eb98c6b4268f8a467289e3cc92',
  'app/public/terms/hm-license-template-1.md': '1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078',
  'docs/architecture/terms/hm-license-template-1.md': '1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078',
}
let bad = 0
for (const [rel, hash] of Object.entries(expected)) {
  const file = path.join(root, rel)
  if (!fs.existsSync(file)) {
    console.log(`FAIL ${rel}: no existe`)
    bad++
    continue
  }
  const buf = fs.readFileSync(file)
  const got = crypto.createHash('sha256').update(buf).digest('hex')
  const crlf = buf.includes(Buffer.from('\r\n'))
  const ok = got === hash
  if (!ok) bad++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${rel} sha256=${got}${crlf ? ' (contiene CRLF)' : ''}`)
}
process.exit(bad ? 1 : 0)
