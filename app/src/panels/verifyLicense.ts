import type { License, TermsVersion, Work } from '../contract'
import { bytesToHex } from '../lib/hex'
import { termsInputFromListing } from '../terms/fromListing'
import { verifyTerms, type FetchBytes, type TermsVerification } from '../terms/registry'

export type TermsCheck = { status: 'running' } | { status: 'error' } | { status: 'unreadable' } | TermsVerification
export type LicenseTermsCheck = TermsCheck & { licenseMatches?: boolean }

/**
 * Verificacion de las condiciones aceptadas: reconstruye el JSON canonico con los datos on-chain de la version
 * (obra + TermsVersion), lo compara con el hash de la VERSION y, ademas, el hash guardado en la LICENCIA.
 */
export async function verifyLicenseTerms(license: License, work: Work, terms: TermsVersion, cfg: { contractId: string; sacId: string }, fetchBytes?: FetchBytes): Promise<LicenseTermsCheck> {
  const v = await verifyTerms(termsInputFromListing({ work, terms }, cfg), fetchBytes)
  const licenseMatches = bytesToHex(license.terms_hash) === bytesToHex(terms.terms_hash)
  return { ...v, licenseMatches }
}

