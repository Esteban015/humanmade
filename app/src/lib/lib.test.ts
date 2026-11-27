import { describe, expect, it } from 'vitest'
import { Keypair, StrKey } from '@stellar/stellar-sdk'
import { explorerUrl } from './explorerUrl'
import { parseU64Id } from './u64'
import { formatXlm } from './xlm'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'

describe('parseU64Id (guia INC3 sec. 11)', () => {
  it('acepta ids validos como bigint', () => {
    expect(parseU64Id('1')).toBe(1n)
    expect(parseU64Id('2')).toBe(2n)
    expect(parseU64Id('18446744073709551615')).toBe(18446744073709551615n)
  })
  it.each(['18446744073709551616', '-1', '+1', '0', '007', '1.5', '1e3', '0x10', 'abc', '', ' 1', '1 ', '１', '99999999999999999999'])(
    'rechaza %j',
    (raw) => {
      expect(parseU64Id(raw)).toBeNull()
    },
  )
})

describe('explorerUrl (guia INC3 sec. 12)', () => {
  const hash = 'a'.repeat(64)
  const account = StrKey.encodeEd25519PublicKey(Keypair.random().rawPublicKey())
  it('tx valida solo en minusculas; no normaliza mayusculas (DEF-LINK-1)', () => {
    expect(explorerUrl.tx(hash)).toBe(`https://stellar.expert/explorer/testnet/tx/${hash}`)
    expect(explorerUrl.tx(hash.toUpperCase())).toBeNull()
    expect(explorerUrl.tx('A'.repeat(64))).toBeNull()
  })
  it('tx invalida: 63/65 caracteres, no hex, javascript:', () => {
    expect(explorerUrl.tx('a'.repeat(63))).toBeNull()
    expect(explorerUrl.tx('a'.repeat(65))).toBeNull()
    expect(explorerUrl.tx('g'.repeat(64))).toBeNull()
    expect(explorerUrl.tx('javascript:alert(1)')).toBeNull()
    expect(explorerUrl.tx(`${hash}/../x`)).toBeNull()
  })
  it('contrato y cuenta con checksum', () => {
    expect(explorerUrl.contract(DEPLOYED_CONTRACT_ID)).toBe(
      `https://stellar.expert/explorer/testnet/contract/${DEPLOYED_CONTRACT_ID}`,
    )
    const broken = DEPLOYED_CONTRACT_ID.slice(0, -1) + (DEPLOYED_CONTRACT_ID.endsWith('A') ? 'B' : 'A')
    expect(explorerUrl.contract(broken)).toBeNull()
    expect(explorerUrl.contract('javascript:alert(1)')).toBeNull()
    expect(explorerUrl.account(account)).toBe(`https://stellar.expert/explorer/testnet/account/${account}`)
    expect(explorerUrl.account(DEPLOYED_CONTRACT_ID)).toBeNull() // un C... no es cuenta
    expect(explorerUrl.account('')).toBeNull()
  })
})

describe('formatXlm (stroops -> XLM con bigint)', () => {
  it.each([
    [100000000n, '10'],
    [10000000n, '1'],
    [5000000n, '0,5'],
    [1n, '0,0000001'],
    [39999900n, '3,99999'],
    [0n, '0'],
    [123456789012345678n, '12345678901,2345678'],
    [-15000000n, '-1,5'],
  ])('%s -> %s', (stroops, out) => {
    expect(formatXlm(stroops)).toBe(out)
  })
})
