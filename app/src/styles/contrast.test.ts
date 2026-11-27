import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(process.cwd(), 'src', 'styles', 'tokens.css'), 'utf8')
const token = (name: string): string => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!m) throw new Error(`token --${name} no encontrado`)
  return m[1]
}

function lum(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// [texto, fondo, descripcion del uso]
const TEXT_PAIRS: [string, string, string][] = [
  ['carbon', 'ivory', 'cuerpo sobre marfil'],
  ['carbon', 'paper', 'cuerpo en tarjetas'],
  ['ink-muted', 'ivory', 'texto secundario sobre marfil'],
  ['ink-muted', 'paper', 'texto secundario en tarjetas'],
  ['ink-muted', 'sage-tint', 'boton no disponible'],
  ['forest', 'ivory', 'titulos y enlaces sobre marfil'],
  ['forest', 'paper', 'titulos en tarjetas'],
  ['forest', 'sage-tint', 'avisos y badge ok'],
  ['forest', 'sage', 'badge info y badge de red'],
  ['ivory', 'forest', 'hero, footer y badge demo'],
  ['sage', 'forest', 'eyebrow y enlaces del footer'],
  ['carbon', 'terracotta', 'boton primario'],
  ['carbon', 'terracotta-tint', 'badge y aviso de advertencia'],
  ['terracotta-ink', 'ivory', 'terracota como texto'],
  ['danger-ink', 'danger-tint', 'errores y badge QA'],
  ['danger-ink', 'paper', 'badge QA'],
]

describe('contraste AA (>= 4.5:1) de las combinaciones de texto usadas', () => {
  it.each(TEXT_PAIRS)('%s sobre %s (%s)', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })
  it('documenta por que la terracota no se usa como texto sobre marfil', () => {
    expect(contrast(token('terracotta'), token('ivory'))).toBeLessThan(4.5)
  })
  it('la paleta de marca coincide con la pedida', () => {
    expect([token('forest'), token('ivory'), token('terracotta'), token('sage'), token('carbon')]).toEqual([
      '#182b27', '#f7f4ed', '#d97757', '#a4c3a2', '#252525',
    ])
  })
})
