// I3-SEC-04: tras firmar, el hash del XDR devuelto por la wallet debe ser el de la tx ensamblada y simulada.
// Claves efimeras generadas en el test; nada se envia a la red.
import { Account, Keypair, Networks, Operation, TransactionBuilder, type Transaction } from '@stellar/stellar-sdk'
import { describe, expect, it } from 'vitest'
import { SignFailure, accountMissing, signAssembled } from './port'

const kp = Keypair.random()
const build = (seq: string) =>
  new TransactionBuilder(new Account(kp.publicKey(), seq), { fee: '100', networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.bumpSequence({ bumpTo: '1000' }))
    .setTimeout(60)
    .build()

function fakeAssembled(built: Transaction) {
  const o = {
    built,
    signed: undefined as Transaction | undefined,
    async sign(opts: { signTransaction: (x: string) => Promise<{ signedTxXdr: string; error?: { message: string } }> }) {
      const r = await opts.signTransaction(built.toXDR())
      if (r.error) throw new Error(r.error.message)
      o.signed = TransactionBuilder.fromXDR(r.signedTxXdr, Networks.TESTNET) as Transaction
    },
  }
  return o
}

describe('signAssembled (I3-SEC-04)', () => {
  it('misma tx firmada => ok, hash igual al de la tx simulada', async () => {
    const built = build('1')
    const a = fakeAssembled(built)
    const r = await signAssembled(a, async (x) => {
      const t = TransactionBuilder.fromXDR(x, Networks.TESTNET) as Transaction
      t.sign(kp)
      return { ok: true, signedTxXdr: t.toXDR(), signerAddress: kp.publicKey() }
    }, new Map())
    expect(r.hash).toBe(Buffer.from(built.hash()).toString('hex'))
  })
  it('la wallet devuelve OTRA tx => SignFailure wallet_error y no queda registrada para enviar', async () => {
    const other = build('2')
    other.sign(kp)
    const map = new Map()
    const a = fakeAssembled(build('1'))
    await expect(signAssembled(a, async () => ({ ok: true, signedTxXdr: other.toXDR(), signerAddress: kp.publicKey() }), map)).rejects.toMatchObject({
      constructor: SignFailure,
      result: { ok: false, kind: 'wallet_error' },
    })
    expect(map.size).toBe(0)
  })
  it('sin tx ensamblada para comparar => aborta (fail-closed)', async () => {
    const built = build('1')
    const a = { ...fakeAssembled(built), built: undefined }
    await expect(signAssembled(a, async (x) => ({ ok: true, signedTxXdr: x, signerAddress: kp.publicKey() }), new Map())).rejects.toBeInstanceOf(SignFailure)
  })
})

describe('accountMissing (DEF-BAL-1)', () => {
  it('true solo con "Account not found"; false si existe u otro error', async () => {
    expect(await accountMissing({ getAccount: async () => { throw new Error('Account not found: GXXX') } }, 'G')).toBe(true)
    expect(await accountMissing({ getAccount: async () => ({}) as never }, 'G')).toBe(false)
    expect(await accountMissing({ getAccount: async () => { throw new Error('network down') } }, 'G')).toBe(false)
  })
})
