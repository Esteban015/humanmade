import { describe, expect, it } from 'vitest'
import { loadNetworkConfig, TESTNET_PASSPHRASE } from './network'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from './deployed'

const ok = {
  VITE_NETWORK_PASSPHRASE: TESTNET_PASSPHRASE,
  VITE_RPC_URL: 'https://soroban-testnet.stellar.org',
  VITE_CONTRACT_ID: DEPLOYED_CONTRACT_ID,
  VITE_SAC_ID: DEPLOYED_SAC_ID,
}

describe('guarda testnet-only', () => {
  it('acepta testnet (con y sin barra final)', () => {
    const c = loadNetworkConfig(ok)
    expect(c.networkPassphrase).toBe(TESTNET_PASSPHRASE)
    expect(c.contractId).toBe(DEPLOYED_CONTRACT_ID)
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'https://soroban-testnet.stellar.org/' })).not.toThrow()
  })
  it('rechaza localhost y 127.0.0.1 (ya no hay excepcion local)', () => {
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'http://localhost:8000/rpc' })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'https://localhost:8000/' })).toThrow(/allowlist/)
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'http://127.0.0.1:8000/' })).toThrow()
  })
  it('rechaza una passphrase que no es la de testnet (mainnet incluida)', () => {
    // El literal de mainnet esta bloqueado por el hook del repo; se usa un valor no-testnet generico.
    expect(() => loadNetworkConfig({ ...ok, VITE_NETWORK_PASSPHRASE: 'Non-testnet network passphrase' })).toThrow(
      /passphrase/,
    )
  })
  it('rechaza passphrase ausente o con variacion', () => {
    expect(() => loadNetworkConfig({ ...ok, VITE_NETWORK_PASSPHRASE: undefined })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_NETWORK_PASSPHRASE: TESTNET_PASSPHRASE + ' ' })).toThrow()
  })
  it('rechaza RPC fuera de la allowlist', () => {
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'https://rpc.example.org' })).toThrow(/allowlist/)
  })
  it('rechaza host que solo contiene el dominio permitido', () => {
    expect(() =>
      loadNetworkConfig({ ...ok, VITE_RPC_URL: 'https://soroban-testnet.stellar.org.evil.example' }),
    ).toThrow(/allowlist/)
  })
  it('rechaza RPC ausente, invalida, http, con credenciales, query o hash', () => {
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: undefined })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'no-es-url' })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'http://soroban-testnet.stellar.org' })).toThrow(/https/)
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'https://u:p@soroban-testnet.stellar.org/' })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'https://soroban-testnet.stellar.org/?x=1' })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'https://soroban-testnet.stellar.org/#a' })).toThrow()
  })
})
