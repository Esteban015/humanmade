// Reconstruccion del JSON canonico de terminos (guia INC3 sec. 14.2; identico a scripts/stellar/demo/make-terms.mjs).
import { sha256Hex } from '../lib/hex'

export interface CanonicalTermsInput {
  templateSha256: string
  contractId: string
  workId: bigint
  contentHash: string // hex minusculas
  owner: string
  version: number
  priceStroops: bigint
  paymentAsset: string
  aiTrainingAllowed: boolean
}

export function buildCanonicalTerms(i: CanonicalTermsInput): string {
  const o: Record<string, string | number | boolean> = {
    schema: 'humanmade.terms/1',
    template_sha256: i.templateSha256,
    contract_id: i.contractId,
    work_id: String(i.workId),
    content_hash: i.contentHash,
    owner: i.owner,
    version: i.version,
    price_stroops: String(i.priceStroops),
    payment_asset: i.paymentAsset,
    ai_training_allowed: i.aiTrainingAllowed,
  }
  return JSON.stringify(Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])))
}

export async function computeTermsHash(i: CanonicalTermsInput): Promise<string> {
  return sha256Hex(new TextEncoder().encode(buildCanonicalTerms(i)))
}
