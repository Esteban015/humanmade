// Registro de plantillas: template_sha256 -> archivo en /terms/ (guia INC3 sec. 14.1). Inmutables.
import { sha256Hex } from '../lib/hex'
import { buildCanonicalTerms, computeTermsHash, type CanonicalTermsInput } from './canonical'

export interface TemplateEntry {
  sha256: string
  file: string
  use: 'demo' | 'product'
}

export const TEMPLATE_REGISTRY: readonly TemplateEntry[] = [
  { sha256: 'cf30a3ff9c2405f8234e7cc36571dd2ed4eec5eb98c6b4268f8a467289e3cc92', file: 'hm-license-template-demo.md', use: 'demo' },
  { sha256: '1779cca243007472c25bc9c5d785aae74f52d408de329e0fab6660b0de53d078', file: 'hm-license-template-1.md', use: 'product' },
]

export type FetchBytes = (relativeUrl: string) => Promise<Uint8Array>

/** Solo URLs relativas del propio origen y nombre de archivo del registro (nunca de query ni de la cadena). */
export const defaultFetchBytes: FetchBytes = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return new Uint8Array(await res.arrayBuffer())
}

export type TermsVerification =
  | { status: 'verified'; template: TemplateEntry; templateText: string; termsHash: string }
  | { status: 'mismatch' }
  | { status: 'template-invalid'; template: TemplateEntry }

export type TermsOnChain = Omit<CanonicalTermsInput, 'templateSha256'> & { onChainTermsHash: string }

/**
 * Para cada plantilla del registro reconstruye el JSON con los datos on-chain, hashea y compara.
 * La que coincide es la de esa version. Despues descarga el archivo y valida su SHA-256 por bytes.
 */
export async function verifyTerms(
  data: TermsOnChain,
  fetchBytes: FetchBytes = (u) => defaultFetchBytes(u),
  registry: readonly TemplateEntry[] = TEMPLATE_REGISTRY,
): Promise<TermsVerification> {
  const expected = data.onChainTermsHash.toLowerCase()
  for (const entry of registry) {
    const hash = await computeTermsHash({ ...data, templateSha256: entry.sha256 })
    if (hash !== expected) continue
    const bytes = await fetchBytes(`/terms/${entry.file}`)
    if ((await sha256Hex(bytes)) !== entry.sha256) return { status: 'template-invalid', template: entry }
    return { status: 'verified', template: entry, templateText: new TextDecoder().decode(bytes), termsHash: hash }
  }
  return { status: 'mismatch' }
}

export { buildCanonicalTerms }
