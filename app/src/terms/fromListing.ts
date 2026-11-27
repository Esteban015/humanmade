import type { Listing } from '../contract'
import type { NetworkConfig } from '../config/network'
import { bytesToHex } from '../lib/hex'
import type { TermsOnChain } from './registry'

/** Entradas de la reconstruccion (guia INC3 sec. 14.2) a partir de datos del contrato y de la config validada. */
export function termsInputFromListing(listing: Listing, cfg: Pick<NetworkConfig, 'contractId' | 'sacId'>): TermsOnChain {
  const { work, terms } = listing
  return {
    contractId: cfg.contractId,
    workId: work.id,
    contentHash: bytesToHex(work.content_hash),
    owner: work.owner,
    version: terms.version,
    priceStroops: terms.price,
    paymentAsset: cfg.sacId, // payment_token() == VITE_SAC_ID (comprobado por ConfigGate)
    aiTrainingAllowed: terms.ai_training_allowed,
    onChainTermsHash: bytesToHex(terms.terms_hash),
  }
}
