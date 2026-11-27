import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildCanonicalTerms, computeTermsHash } from './canonical'
import { termsInputFromListing } from './fromListing'
import { TEMPLATE_REGISTRY, verifyTerms, type FetchBytes } from './registry'
import { sha256Hex } from '../lib/hex'
import { CFG, CREATOR, WORK2_CONTENT_HASH, WORK2_TERMS_HASH, mockListing } from '../test/fixtures'

const TERMS_DIR = join(process.cwd(), 'public', 'terms')
const readTerm = (f: string) => new Uint8Array(readFileSync(join(TERMS_DIR, f)))
const fsFetch: FetchBytes = async (url) => readTerm(url.replace('/terms/', ''))

const DEMO_SHA = 'cf30a3ff9c2405f8234e7cc36571dd2ed4eec5eb98c6b4268f8a467289e3cc92'
const T1_SHA = '1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078'

describe('plantillas inmutables en app/public/terms', () => {
  it('el SHA-256 por bytes de cada archivo coincide con su clave del registro', async () => {
    expect(TEMPLATE_REGISTRY.map((e) => e.sha256).sort()).toEqual([DEMO_SHA, T1_SHA].sort())
    for (const e of TEMPLATE_REGISTRY) expect(await sha256Hex(readTerm(e.file))).toBe(e.sha256)
  })
  it('los archivos no contienen CRLF (el hash depende de LF)', () => {
    for (const e of TEMPLATE_REGISTRY) expect(Buffer.from(readTerm(e.file)).includes(Buffer.from('\r\n'))).toBe(false)
  })
})

describe('buildCanonicalTerms / reconstruccion de la obra 2 v1 (guia sec. 14)', () => {
  const input = {
    templateSha256: DEMO_SHA,
    contractId: CFG.contractId,
    workId: 2n,
    contentHash: WORK2_CONTENT_HASH,
    owner: CREATOR,
    version: 1,
    priceStroops: 100000000n,
    paymentAsset: CFG.sacId,
    aiTrainingAllowed: false,
  }
  it('JSON identico byte a byte a docs/deployment/demo-terms-work-2-v1.json', () => {
    const expected = readFileSync(join(process.cwd(), '..', 'docs', 'deployment', 'demo-terms-work-2-v1.json'), 'utf8').trim()
    expect(buildCanonicalTerms(input)).toBe(expected)
  })
  it('hash de la obra 2 v1 = 1cc70ae5...0791', async () => {
    expect(await computeTermsHash(input)).toBe('1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791')
  })
  it('claves ordenadas, tipos correctos (work_id y price como string, version numero)', () => {
    const o = JSON.parse(buildCanonicalTerms(input))
    expect(Object.keys(o)).toEqual([...Object.keys(o)].sort())
    expect(Object.keys(o)).toHaveLength(10)
    expect(o.work_id).toBe('2')
    expect(o.price_stroops).toBe('100000000')
    expect(o.version).toBe(1)
    expect(o.ai_training_allowed).toBe(false)
  })
})

describe('verifyTerms (MOCK de listing con datos reales de la obra 2; archivos leidos de disco)', () => {
  it('verificado: encuentra la plantilla demo y devuelve su texto', async () => {
    const data = termsInputFromListing(mockListing(), CFG)
    const v = await verifyTerms(data, fsFetch)
    expect(v.status).toBe('verified')
    if (v.status === 'verified') {
      expect(v.template.sha256).toBe(DEMO_SHA)
      expect(v.termsHash).toBe(WORK2_TERMS_HASH)
      expect(v.templateText.length).toBeGreaterThan(20)
    }
  })
  it('no coincide: hash on-chain distinto (caso obra 1 alterada, abab...)', async () => {
    const data = termsInputFromListing(mockListing({ id: 1n, termsHash: 'ab'.repeat(32), version: 2, ai: true }), CFG)
    expect((await verifyTerms(data, fsFetch)).status).toBe('mismatch')
  })
  it('no coincide si cambia el precio o el permiso de IA', async () => {
    expect((await verifyTerms(termsInputFromListing(mockListing({ price: 100000001n }), CFG), fsFetch)).status).toBe('mismatch')
    expect((await verifyTerms(termsInputFromListing(mockListing({ ai: true }), CFG), fsFetch)).status).toBe('mismatch')
  })
  it('template-invalid si los bytes descargados no tienen el SHA-256 del registro', async () => {
    const tampered: FetchBytes = async () => new TextEncoder().encode('texto alterado')
    const v = await verifyTerms(termsInputFromListing(mockListing(), CFG), tampered)
    expect(v.status).toBe('template-invalid')
  })
  it('error de descarga se propaga (la UI lo muestra como fallo de verificacion)', async () => {
    const failing: FetchBytes = async () => {
      throw new Error('HTTP 404')
    }
    await expect(verifyTerms(termsInputFromListing(mockListing(), CFG), failing)).rejects.toThrow()
  })
})
