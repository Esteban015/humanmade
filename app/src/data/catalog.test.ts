import { describe, expect, it } from 'vitest'
import type { Listing } from '../contract'
import { sortCatalog } from './featured'

const mk = (id: bigint) => ({ work: { id } }) as unknown as Listing

describe('sortCatalog', () => {
  it('obra con vista previa primero, luego demo (obra 2), luego work.id descendente', () => {
    const items = [mk(5n), mk(2n), mk(4n), mk(3n)]
    const out = sortCatalog(items, (l) => l.work.id === 3n)
    expect(out.map((l) => l.work.id)).toEqual([3n, 2n, 5n, 4n])
  })
  it('no agrega ni elimina obras y no muta la entrada', () => {
    const items = [mk(2n), mk(7n)]
    const out = sortCatalog(items, () => false)
    expect(out).toHaveLength(2)
    expect(items.map((l) => l.work.id)).toEqual([2n, 7n])
  })
})
