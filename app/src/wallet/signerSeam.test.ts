// W-07: la wallet mock puede devolver un firmante distinto del conectado (seam aditivo `signerAddress`).
import { describe, expect, it, vi } from 'vitest'

const wallet = vi.hoisted(() => ({ current: undefined as undefined | Record<string, unknown> }))
vi.mock('./testSeam', () => ({ E2E: true, testWallet: () => wallet.current }))
vi.mock('@stellar/freighter-api', () => ({ WatchWalletChanges: class {} }))

import { sign } from './adapter'

const ADDR = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'
const OTHER = 'GBKF5EX3HMTKYGRLFZCPVQPR3FRV4QKOP4FC5HTVLD6JK5H6SDUS4RU4'

describe('seam signerAddress', () => {
  it('firmante distinto => signer_mismatch sin mutar address', async () => {
    wallet.current = { installed: true, address: ADDR, signerAddress: OTHER, signBehavior: 'ok' }
    expect(await sign('XDR', { address: ADDR })).toMatchObject({ ok: false, kind: 'signer_mismatch' })
    expect(wallet.current.address).toBe(ADDR)
  })
  it('sin signerAddress => firma con address (compatible hacia atras)', async () => {
    wallet.current = { installed: true, address: ADDR, signBehavior: 'ok' }
    expect(await sign('XDR', { address: ADDR })).toMatchObject({ ok: true, signerAddress: ADDR })
  })
})
