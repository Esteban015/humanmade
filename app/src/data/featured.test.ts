import { describe, expect, it } from 'vitest'
import { mockListing } from '../test/fixtures'
import { pickFeatured } from './featured'

const L = (id: bigint, active = true) => mockListing({ id, active })

describe('pickFeatured (datos reales, sin obra 1)', () => {
  it('excluye la obra 1 y las inactivas, maximo 3, id descendente', () => {
    const r = pickFeatured([L(1n), L(2n), L(4n), L(5n, false), L(6n), L(7n)], () => false)
    expect(r.map((l) => l.work.id)).toEqual([7n, 6n, 4n])
  })
  it('las que tienen vista previa van primero', () => {
    const r = pickFeatured([L(2n), L(3n), L(9n)], (l) => l.work.id === 3n)
    expect(r.map((l) => l.work.id)).toEqual([3n, 9n, 2n])
  })
  it('sin obras: lista vacia (nunca se rellena con fixtures)', () => {
    expect(pickFeatured([L(1n)])).toEqual([])
  })
})
