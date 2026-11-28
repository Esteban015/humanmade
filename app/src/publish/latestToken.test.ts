import { describe, expect, it } from 'vitest'
import { createLatestToken } from './latestToken'

describe('createLatestToken', () => {
  it('solo el ultimo token es vigente', () => {
    const g = createLatestToken()
    const a = g.next()
    expect(g.isCurrent(a)).toBe(true)
    const b = g.next()
    expect(g.isCurrent(a)).toBe(false)
    expect(g.isCurrent(b)).toBe(true)
  })

  it('una carrera de hash descarta el resultado del archivo anterior', async () => {
    const g = createLatestToken()
    let hashHex: string | null = null
    const run = async (delay: number, value: string) => {
      const tok = g.next()
      await new Promise((r) => setTimeout(r, delay))
      if (g.isCurrent(tok)) hashHex = value
    }
    await Promise.all([run(30, 'viejo'), run(5, 'nuevo')])
    expect(hashHex).toBe('nuevo')
  })
})
