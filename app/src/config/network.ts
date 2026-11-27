// Configuracion de red. SOLO TESTNET (THREAT-MODEL SEC-06 / SEC-07).
// Falla de forma ruidosa si la passphrase o la RPC no son de testnet.

export const TESTNET_PASSPHRASE = 'Test SDF Network ; September 2015'
export const RPC_HOST_ALLOWLIST = ['soroban-testnet.stellar.org', 'localhost', '127.0.0.1'] as const

export interface NetworkConfig {
  networkPassphrase: string
  rpcUrl: string
  contractId: string
  sacId: string
}

export type RawNetworkEnv = Partial<
  Record<'VITE_NETWORK_PASSPHRASE' | 'VITE_RPC_URL' | 'VITE_CONTRACT_ID' | 'VITE_SAC_ID', string | undefined>
>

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
  if (!(RPC_HOST_ALLOWLIST as readonly string[]).includes(url.hostname)) {
    throw new Error(`RPC rechazada: "${url.hostname}" no esta en la allowlist de testnet.`)
  }
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  if (url.protocol !== 'https:' && !(isLocal && url.protocol === 'http:')) {
    throw new Error('RPC rechazada: se requiere https (http solo en localhost).')
  }

  return {
    networkPassphrase: passphrase,
    rpcUrl: url.toString(),
    contractId: env.VITE_CONTRACT_ID ?? '',
    sacId: env.VITE_SAC_ID ?? '',
  }
}

export function getNetworkConfig(): NetworkConfig {
  return loadNetworkConfig(import.meta.env)
}
