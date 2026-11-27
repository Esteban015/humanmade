// Validacion fail-closed de la configuracion (guia INC3 sec. 10.3). Funcion pura: no lanza hacia la UI.
import { StrKey } from '@stellar/stellar-sdk'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from './deployed'
import { loadNetworkConfig, TESTNET_PASSPHRASE, type NetworkConfig, type RawNetworkEnv } from './network'
import type { TextKey } from '../i18n'

export type ConfigErrorKey = Extract<TextKey, `config.err.${string}`>

export type ValidationResult = { ok: true; config: NetworkConfig } | { ok: false; errors: ConfigErrorKey[] }

/** Unico default admitido para el RPC cuando falta VITE_RPC_URL. */
export const DEFAULT_RPC_URL = 'https://soroban-testnet.stellar.org/'

/**
 * Si falta una VITE_* se usan las constantes desplegadas compiladas (los unicos valores admitidos), asi
 * `npm run dev` funciona sin archivo de entorno local. Si esta presente y es distinta (incluida vacia), falla.
 */
export function validateConfig(rawEnv: RawNetworkEnv): ValidationResult {
  const env: RawNetworkEnv = {
    VITE_NETWORK_PASSPHRASE: rawEnv.VITE_NETWORK_PASSPHRASE ?? TESTNET_PASSPHRASE,
    VITE_RPC_URL: rawEnv.VITE_RPC_URL ?? DEFAULT_RPC_URL,
    VITE_CONTRACT_ID: rawEnv.VITE_CONTRACT_ID ?? DEPLOYED_CONTRACT_ID,
    VITE_SAC_ID: rawEnv.VITE_SAC_ID ?? DEPLOYED_SAC_ID,
  }
  const errors: ConfigErrorKey[] = []
  let base: NetworkConfig | null = null
  try {
    base = loadNetworkConfig(env)
  } catch (e) {
    const msg = e instanceof Error ? e.message : ''
    errors.push(msg.includes('passphrase') ? 'config.err.passphrase' : 'config.err.rpc')
    // Si la passphrase falla, igualmente comprobamos el RPC para dar el motivo completo.
    if (msg.includes('passphrase')) {
      try {
        loadNetworkConfig({ ...env, VITE_NETWORK_PASSPHRASE: 'Test SDF Network ; September 2015' })
      } catch {
        errors.push('config.err.rpc')
      }
    }
  }

  const contractId = env.VITE_CONTRACT_ID
  if (!contractId || !StrKey.isValidContract(contractId) || contractId !== DEPLOYED_CONTRACT_ID) {
    errors.push('config.err.contract')
  }
  const sacId = env.VITE_SAC_ID
  if (!sacId || !StrKey.isValidContract(sacId) || sacId !== DEPLOYED_SAC_ID) {
    errors.push('config.err.sac')
  }

  if (errors.length > 0 || !base) return { ok: false, errors }
  return { ok: true, config: Object.freeze({ ...base, contractId: contractId as string, sacId: sacId as string }) }
}
