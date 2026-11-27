// FIXTURES DE TEST. MOCK: no son lecturas de la cadena ni transacciones. Los campos que entran al hash de terminos
// de la obra 2 v1 son los publicados en docs/deployment/CONTRACTS.md y docs/deployment/demo-terms-work-2-v1.json.
import type { License, Listing } from '../contract'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from '../config/deployed'

export const CREATOR = 'GBI56T6KFJ6C4O7ASH3RGJAWIFDVSBJ73FGVO6PD5B2OSFSHOUBLSXUM'
export const WORK2_CONTENT_HASH = 'd9b819e991839d02e3899e6b3e0d9e8a2d90c91f2b259cc5d0e0b103f9a47e2c'
export const WORK2_TERMS_HASH = '1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791'
export const CFG = { contractId: DEPLOYED_CONTRACT_ID, sacId: DEPLOYED_SAC_ID }

export function hexToBytes(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16)))
}

export function mockListing(over: { id?: bigint; title?: string; description?: string; termsHash?: string; price?: bigint; ai?: boolean; version?: number; active?: boolean; termsUri?: string } = {}): Listing {
  const id = over.id ?? 2n
  return {
    work: {
      active: over.active ?? true,
      consent_ai_training_allowed: over.ai ?? false,
      consent_declared_at: 1_764_000_000n,
      content_hash: hexToBytes(WORK2_CONTENT_HASH) as unknown as Listing['work']['content_hash'],
      created_at: 1_764_000_000n,
      current_version: over.version ?? 1,
      description: over.description ?? '[MOCK] descripcion de prueba',
      id,
      owner: CREATOR,
      owner_seq: 1,
      title: over.title ?? '[MOCK] obra de prueba',
    },
    terms: {
      ai_training_allowed: over.ai ?? false,
      consent_declared_at: 1_764_000_000n,
      price: over.price ?? 100000000n,
      published_at: 1_764_000_100n,
      terms_hash: hexToBytes(over.termsHash ?? WORK2_TERMS_HASH) as unknown as Listing['terms']['terms_hash'],
      terms_uri: over.termsUri ?? '',
      version: over.version ?? 1,
      work_id: id,
    },
  }
}

export const BUYER = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'

/** MOCK: licencia de prueba (no esta on-chain). */
export function mockLicense(over: { id?: bigint; workId?: bigint; price?: bigint; version?: number; buyer?: string; ledger?: number; termsHash?: string } = {}): License {
  return {
    ai_training_allowed: false,
    buyer: over.buyer ?? BUYER,
    buyer_seq: 1,
    consent_declared_at: 1_764_000_000n,
    id: over.id ?? 1n,
    ledger: over.ledger ?? 5950795,
    owner: CREATOR,
    price_paid: over.price ?? 100000000n,
    purchased_at: 1_764_000_200n,
    terms_hash: hexToBytes(over.termsHash ?? WORK2_TERMS_HASH) as unknown as License['terms_hash'],
    terms_version: over.version ?? 1,
    work_id: over.workId ?? 2n,
    work_seq: 1,
  }
}
