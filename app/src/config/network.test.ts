import { describe, expect, it } from 'vitest'
import { loadNetworkConfig, TESTNET_PASSPHRASE } from './network'

const ok = {
  VITE_NETWORK_PASSPHRASE: TESTNET_PASSPHRASE,
  VITE_RPC_URL: 'https://soroban-testnet.stellar.org',
  VITE_CONTRACT_ID: '',
  VITE_SAC_ID: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
}

describe('guarda testnet-only', () => {
  it('acepta testnet', () => {
    const c = loadNetworkConfig(ok)
    expect(c.networkPassphrase).toBe(TESTNET_PASSPHRASE)
    expect(c.contractId).toBe('')
  })
  it('acepta localhost', () => {
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'http://localhost:8000/rpc' })).not.toThrow()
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
  it('rechaza RPC ausente, invalida o http remota', () => {
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: undefined })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'no-es-url' })).toThrow()
    expect(() => loadNetworkConfig({ ...ok, VITE_RPC_URL: 'http://soroban-testnet.stellar.org' })).toThrow(/https/)
  })
})
