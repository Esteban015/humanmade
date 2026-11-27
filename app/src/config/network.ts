// Configuracion de red. SOLO TESTNET (THREAT-MODEL SEC-06 / SEC-07, guia INC3 sec. 10).
// Sin localhost ni http. La allowlist de RPC vive en deployed.ts.
import { ALLOWED_RPC_URLS } from './deployed'

export const TESTNET_PASSPHRASE = 'Test SDF Network ; September 2015'

export interface NetworkConfig {
  networkPassphrase: string
  rpcUrl: string
  contractId: string
  sacId: string
}

export type RawNetworkEnv = Partial<
  Record<'VITE_NETWORK_PASSPHRASE' | 'VITE_RPC_URL' | 'VITE_CONTRACT_ID' | 'VITE_SAC_ID', string | undefined>
>

/** Valida passphrase y RPC. Lanza Error si algo no es exactamente el entorno de testnet permitido. */
export function loadNetworkConfig(env: RawNetworkEnv): NetworkConfig {
  const passphrase = env.VITE_NETWORK_PASSPHRASE
  if (passphrase !== TESTNET_PASSPHRASE) {
    throw new Error(`Red rechazada: la passphrase debe ser exactamente "${TESTNET_PASSPHRASE}" (solo testnet).`)
  }

  const rpcRaw = env.VITE_RPC_URL
  if (!rpcRaw) throw new Error('VITE_RPC_URL no definida.')
  let url: URL
  try {
    url = new URL(rpcRaw)
  } catch {
    throw new Error('VITE_RPC_URL no es una URL valida.')
  }
  if (url.protocol !== 'https:') throw new Error('RPC rechazada: se requiere https.')
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('RPC rechazada: sin credenciales, query ni hash.')
  }
  if (!(ALLOWED_RPC_URLS as readonly string[]).includes(url.href)) {
    throw new Error(`RPC rechazada: "${url.href}" no esta en la allowlist de testnet.`)
  }

  return {
    networkPassphrase: passphrase,
    rpcUrl: url.href,
    contractId: env.VITE_CONTRACT_ID ?? '',
    sacId: env.VITE_SAC_ID ?? '',
  }
}
