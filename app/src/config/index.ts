// Unica fuente de configuracion validada. Nada de URL (query/hash) participa aqui (guia sec. 11).
import { validateConfig, type ValidationResult } from './validate'
import type { NetworkConfig } from './network'

let cached: ValidationResult | null = null

export function getConfigResult(): ValidationResult {
  cached ??= validateConfig(import.meta.env)
  return cached
}

/** Lanza si la configuracion no paso la validacion estatica (fail-closed). */
export function getValidatedConfig(): NetworkConfig {
  const r = getConfigResult()
  if (!r.ok) throw new Error(`Configuracion invalida: ${r.errors.join(', ')}`)
  return r.config
}

/** Solo para tests: reinicia la cache. */
export function resetConfigCacheForTests(): void {
  cached = null
}
