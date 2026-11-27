import { describe, expect, it } from 'vitest'
import { sendReject as buyReject } from './flow'
import { sendReject as pubReject } from '../publish/flow'

const cases: [string, 'stale' | 'fee' | 'other'][] = [
  ['txBAD_SEQ', 'stale'],
  ['txbad_seq', 'stale'],
  ['txBadSeq', 'stale'],
  ['txTOO_LATE', 'stale'],
  ['txtoo_late', 'stale'],
  ['txTooLate', 'stale'],
  ['txINSUFFICIENT_FEE', 'fee'],
  ['txinsufficient_fee', 'fee'],
  ['txInsufficientFee', 'fee'],
  ['txBAD_AUTH', 'other'],
]

describe('sendReject normaliza el codigo (quita _ y minusculas)', () => {
  for (const [code, kind] of cases) {
    it(`compra: ${code}`, () => {
      const r = buyReject(code)
      expect(r.msg).toBe(kind === 'stale' ? 'buy.fail.sendStale' : kind === 'fee' ? 'buy.fail.sendFee' : 'buy.fail.send')
      if (kind === 'other') expect(r.params).toEqual({ code })
    })
    it(`publicacion: ${code}`, () => {
      const r = pubReject(code)
      expect(r.msg).toBe(kind === 'stale' ? 'pub.fail.sendStale' : kind === 'fee' ? 'pub.fail.sendFee' : 'pub.fail.send')
    })
  }
})
