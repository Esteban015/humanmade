// Construccion de los terminos a publicar con la plantilla producto (guia INC3 sec. 14). Todo se puede reconstruir
// desde la plantilla + datos on-chain; no depende de localStorage.
import { hexToBytesStrict, sha256Hex } from '../lib/hex'
import { buildCanonicalTerms, computeTermsHash } from '../terms/canonical'
import { TEMPLATE_REGISTRY, defaultFetchBytes, verifyTerms, type FetchBytes } from '../terms/registry'

export const PRODUCT_TEMPLATE = TEMPLATE_REGISTRY.find((t) => t.use === 'product')!

export interface PublishTermsInput {
  contractId: string
  sacId: string
  workId: bigint
  owner: string
  contentHashHex: string
  currentVersion: number
  priceStroops: bigint
  aiTrainingAllowed: boolean
}

export type PublishTerms =
  | {
      status: 'ok'
      version: number
      json: string
      hashHex: string
      hashBytes: Uint8Array
      templateText: string
      templateSha256: string
    }
  | { status: 'error'; reason: 'fetch' | 'template' | 'mismatch' }

/**
 * Reconstruye los terminos de la version current_version + 1 y verifica ANTES de firmar que:
 *  1. el archivo de plantilla servido tiene el SHA-256 del registro,
 *  2. la reconstruccion desde el registro (verifyTerms, el mismo camino que la compra) reproduce el hash.
 */
export async function buildPublishTerms(i: PublishTermsInput, fetchBytes: FetchBytes = defaultFetchBytes): Promise<PublishTerms> {
  let bytes: Uint8Array
  try {
    bytes = await fetchBytes(`/terms/${PRODUCT_TEMPLATE.file}`)
  } catch {
    return { status: 'error', reason: 'fetch' }
  }
  if ((await sha256Hex(bytes)) !== PRODUCT_TEMPLATE.sha256) return { status: 'error', reason: 'template' }
  const version = i.currentVersion + 1
  const input = {
    templateSha256: PRODUCT_TEMPLATE.sha256,
    contractId: i.contractId,
    workId: i.workId,
    contentHash: i.contentHashHex,
    owner: i.owner,
    version,
    priceStroops: i.priceStroops,
    paymentAsset: i.sacId,
    aiTrainingAllowed: i.aiTrainingAllowed,
  }
  const json = buildCanonicalTerms(input)
  const hashHex = await computeTermsHash(input)
  const { templateSha256: _t, ...rest } = input
  void _t
  const check = await verifyTerms({ ...rest, onChainTermsHash: hashHex }, async () => bytes)
  if (check.status !== 'verified' || check.template.sha256 !== PRODUCT_TEMPLATE.sha256 || check.termsHash !== hashHex) {
    return { status: 'error', reason: 'mismatch' }
  }
  return { status: 'ok', version, json, hashHex, hashBytes: hexToBytesStrict(hashHex), templateText: check.templateText, templateSha256: PRODUCT_TEMPLATE.sha256 }
}
