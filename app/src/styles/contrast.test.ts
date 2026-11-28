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
  // Inc 4A (INC4A-UX-SPEC 1.2)
  ['forest', 'terracotta', 'alternativa de boton primario'],
  ['carbon', 'terracotta-hover', 'hover del boton primario'],
  ['terracotta-ink', 'paper', 'enfasis en tarjetas'],
  ['terracotta-ink', 'terracotta-tint', 'enfasis sobre aviso warn (14 px negrita o 16 px)'],
  ['terracotta-ink', 'sage-tint', 'enfasis sobre banda salvia'],
  ['ivory', 'terracotta-ink', 'boton alternativo'],
  ['danger-ink', 'ivory', 'errores sobre marfil'],
  ['ivory-dim', 'forest', 'secundario en hero y footer'],
  ['ivory', 'forest-2', 'tarjeta del hero'],
  ['ivory-dim', 'forest-2', 'secundario sobre superficie elevada'],
  ['sage', 'forest-2', 'enlaces sobre superficie elevada'],
  ['terracotta', 'forest', 'terracota como grafico/texto sobre bosque'],
]

// No texto: bordes de control, iconos y foco (>= 3:1)
const NON_TEXT_PAIRS: [string, string, string][] = [
  ['line-strong', 'ivory', 'borde de control sobre marfil'],
  ['line-strong', 'paper', 'borde de control sobre tarjeta'],
  ['forest', 'ivory', 'anillo de foco sobre marfil'],
  ['forest', 'paper', 'anillo de foco sobre tarjeta'],
  ['forest', 'sage-tint', 'anillo de foco sobre banda salvia'],
  ['ivory', 'forest', 'anillo de foco sobre bosque'],
  ['terracotta-ink', 'ivory', 'foco de inputs'],
]

// Combinaciones PROHIBIDAS (spec 1.2): deben seguir fallando para su uso (texto o control)
const FORBIDDEN: [string, string, number, string][] = [
  ['terracotta', 'ivory', 4.5, 'terracota como texto sobre marfil'],
  ['terracotta', 'paper', 4.5, 'terracota como texto sobre tarjeta'],
  ['ivory', 'terracotta', 4.5, 'texto marfil sobre boton terracota'],
  ['sage', 'ivory', 3, 'salvia como texto o borde esencial sobre marfil'],
  ['sage', 'paper', 3, 'salvia como texto o borde esencial sobre tarjeta'],
  ['line', 'ivory', 3, 'line como borde de control sobre marfil'],
  ['line', 'paper', 3, 'line como borde de control sobre tarjeta'],
]

describe('contraste AA (>= 4.5:1) de las combinaciones de texto usadas', () => {
  it.each(TEXT_PAIRS)('%s sobre %s (%s)', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })
  it.each(NON_TEXT_PAIRS)('no texto >= 3:1: %s sobre %s (%s)', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(3)
  })
  it.each(FORBIDDEN)('prohibido: %s sobre %s queda bajo %d:1 (%s)', (fg, bg, min) => {
    expect(contrast(token(fg), token(bg))).toBeLessThan(min)
  })
  it('los tokens nuevos tienen el valor de la spec', () => {
    expect([token('forest-2'), token('ivory-dim'), token('line-strong')]).toEqual(['#24403a', '#d8d6cc', '#8a8576'])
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
