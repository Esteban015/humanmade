import { useAsync, type AsyncState } from '../hooks/useAsync'
import type { License } from '../contract'
import { defaultStore } from '../purchase/pending'
import { hashDepsForApp, resolveLicenseHash, type HashDeps, type HashLookup } from '../data/txHash'

/** Resuelve el hash verificable de una licencia (deps inyectables para pruebas). */
export function useLicenseHash(license: License, deps?: HashDeps): AsyncState<HashLookup> {
  const { state } = useAsync<HashLookup>(() => resolveLicenseHash(license, deps ?? hashDepsForApp(defaultStore())), `hash:${license.id.toString()}`)
  return state
}
