import { describe, expect, it } from 'vitest'
import { Error as ContractError, createLicenseRegistryClient, TESTNET_CONTRACT_ID } from './index'
import { TESTNET_PASSPHRASE } from '../config/network'

describe('cliente LicenseRegistry (sin red)', () => {
  const c = createLicenseRegistryClient()
  it('apunta a testnet y al contract id desplegado', () => {
    expect(c.options.networkPassphrase).toBe(TESTNET_PASSPHRASE)
    expect(c.options.contractId).toBe(TESTNET_CONTRACT_ID)
    expect(TESTNET_CONTRACT_ID).toBe('CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV')
  })
  it('expone las 24 funciones del spec (23 + constructor)', () => {
    expect(c.spec.funcs().length).toBe(24)
  })
  it('enum de errores 1..17', () => {
    expect(Object.keys(ContractError).map(Number)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1))
    expect((ContractError as Record<number, { message: string }>)[13].message).toBe('AlreadyLicensed')
  })
})
