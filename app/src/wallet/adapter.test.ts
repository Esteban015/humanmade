// MOCK de @stellar/freighter-api (declarado como mock; no son firmas ni transacciones reales). Cubre C5/C6/C7.
import { beforeEach, describe, expect, it, vi } from 'vitest'

const f = vi.hoisted(() => ({
  isConnected: vi.fn(),
  requestAccess: vi.fn(),
  getAddress: vi.fn(),
  getNetwork: vi.fn(),
  signTransaction: vi.fn(),
  WatchWalletChanges: class {
    watch() {
      return {}
    }
    stop() {}
  },
}))
vi.mock('@stellar/freighter-api', () => f)

import { TESTNET_PASSPHRASE } from '../config/network'
import { connect, isInstalled, sign } from './adapter'

const ADDR = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'
const OTHER = 'GBKF5EX3HMTKYGRLFZCPVQPR3FRV4QKOP4FC5HTVLD6JK5H6SDUS4RU4'

beforeEach(() => {
  for (const k of ['isConnected', 'requestAccess', 'getAddress', 'getNetwork', 'signTransaction'] as const) f[k].mockReset()
  f.getNetwork.mockResolvedValue({ network: 'TESTNET', networkPassphrase: TESTNET_PASSPHRASE })
})

describe('sign (C5/C6/C7)', () => {
  it('C5: pasa networkPassphrase de testnet y address; resultado ok', async () => {
    f.signTransaction.mockResolvedValue({ signedTxXdr: 'SIGNED', signerAddress: ADDR })
    const r = await sign('XDR', { address: ADDR })
    expect(r).toEqual({ ok: true, signedTxXdr: 'SIGNED', signerAddress: ADDR })
    expect(f.signTransaction).toHaveBeenCalledWith('XDR', { networkPassphrase: TESTNET_PASSPHRASE, address: ADDR })
  })
  it('C5: red distinta => no llama a la wallet', async () => {
    f.getNetwork.mockResolvedValue({ network: 'FUTURENET', networkPassphrase: 'Test SDF Future Network ; October 2022' })
    const r = await sign('XDR', { address: ADDR })
    expect(r).toMatchObject({ ok: false, kind: 'wrong_network' })
    expect(f.signTransaction).not.toHaveBeenCalled()
  })
  it('C5: si no se puede leer la red => bloquea', async () => {
    f.getNetwork.mockResolvedValue({ error: { code: -1, message: 'x' } })
    expect(await sign('XDR', { address: ADDR })).toMatchObject({ ok: false, kind: 'wrong_network' })
    expect(f.signTransaction).not.toHaveBeenCalled()
  })
  it('C6: firmante distinto de la direccion esperada => signer_mismatch', async () => {
    f.signTransaction.mockResolvedValue({ signedTxXdr: 'SIGNED', signerAddress: OTHER })
    expect(await sign('XDR', { address: ADDR })).toMatchObject({ ok: false, kind: 'signer_mismatch' })
  })
  it('C7: code -4 => cancelled', async () => {
    f.signTransaction.mockResolvedValue({ signedTxXdr: '', signerAddress: '', error: { code: -4, message: 'The user rejected this request.' } })
    expect(await sign('XDR', { address: ADDR })).toMatchObject({ ok: false, kind: 'cancelled' })
  })
  it('C7: otro error => wallet_error (con mensaje)', async () => {
    f.signTransaction.mockResolvedValue({ signedTxXdr: '', signerAddress: '', error: { code: -1, message: 'locked' } })
    expect(await sign('XDR', { address: ADDR })).toEqual({ ok: false, kind: 'wallet_error', message: 'locked' })
  })
  it('C7: signedTxXdr vacio sin error NUNCA es exito', async () => {
    f.signTransaction.mockResolvedValue({ signedTxXdr: '', signerAddress: ADDR })
    expect(await sign('XDR', { address: ADDR })).toMatchObject({ ok: false, kind: 'wallet_error' })
  })
  it('excepcion de la wallet => wallet_error', async () => {
    f.signTransaction.mockRejectedValue(new Error('boom'))
    expect(await sign('XDR', { address: ADDR })).toMatchObject({ ok: false, kind: 'wallet_error' })
  })
})

describe('connect / isInstalled', () => {
  it('no instalada => not_installed y no pide acceso', async () => {
    f.isConnected.mockResolvedValue({ isConnected: false })
    expect(await isInstalled()).toBe(false)
    expect(await connect()).toMatchObject({ ok: false, kind: 'not_installed' })
    expect(f.requestAccess).not.toHaveBeenCalled()
  })
  it('permiso denegado => denied', async () => {
    f.isConnected.mockResolvedValue({ isConnected: true })
    f.requestAccess.mockResolvedValue({ address: '', error: { code: -4, message: 'denied' } })
    expect(await connect()).toMatchObject({ ok: false, kind: 'denied' })
  })
  it('ok => devuelve la direccion', async () => {
    f.isConnected.mockResolvedValue({ isConnected: true })
    f.requestAccess.mockResolvedValue({ address: ADDR })
    expect(await connect()).toEqual({ ok: true, address: ADDR })
  })
})
