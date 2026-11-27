import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Error as ContractError, createLicenseRegistryClient } from './index'
import { TESTNET_PASSPHRASE } from '../config/network'
import { resetConfigCacheForTests } from '../config'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from '../config/deployed'

function stubValidEnv() {
  vi.stubEnv('VITE_NETWORK_PASSPHRASE', TESTNET_PASSPHRASE)
  vi.stubEnv('VITE_RPC_URL', 'https://soroban-testnet.stellar.org/')
  vi.stubEnv('VITE_CONTRACT_ID', DEPLOYED_CONTRACT_ID)
  vi.stubEnv('VITE_SAC_ID', DEPLOYED_SAC_ID)
  resetConfigCacheForTests()
}

describe('cliente LicenseRegistry (sin red)', () => {
  beforeEach(stubValidEnv)
  afterEach(() => {
    vi.unstubAllEnvs()
    resetConfigCacheForTests()
  })

  it('apunta a testnet y al contract id validado', () => {
    const c = createLicenseRegistryClient()
    expect(c.options.networkPassphrase).toBe(TESTNET_PASSPHRASE)
    expect(c.options.contractId).toBe(DEPLOYED_CONTRACT_ID)
    expect(c.options.rpcUrl).toBe('https://soroban-testnet.stellar.org/')
  })
  it('I2-SEC-06: ignora overrides de contractId/rpcUrl', () => {
    const evil = { contractId: 'CAAA', rpcUrl: 'https://evil.example' } as unknown as Parameters<
      typeof createLicenseRegistryClient
    >[0]
    const c = createLicenseRegistryClient(evil)
    expect(c.options.contractId).toBe(DEPLOYED_CONTRACT_ID)
    expect(c.options.rpcUrl).toBe('https://soroban-testnet.stellar.org/')
  })
  it('fail-closed: lanza si la config es invalida', () => {
    vi.stubEnv('VITE_CONTRACT_ID', '')
    resetConfigCacheForTests()
    expect(() => createLicenseRegistryClient()).toThrow(/Configuracion invalida/)
  })
  it('expone las 24 funciones del spec (23 + constructor)', () => {
    expect(createLicenseRegistryClient().spec.funcs().length).toBe(24)
  })
  it('enum de errores 1..17', () => {
    expect(Object.keys(ContractError).map(Number)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1))
    expect((ContractError as Record<number, { message: string }>)[13].message).toBe('AlreadyLicensed')
  })
})
