import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatSize, overBytes, previewKind } from './preview'
import { utf8Bytes } from './validate'

describe('filtro de tipos de la vista previa local', () => {
  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])('%s tiene vista previa', (type) => {
    expect(previewKind({ type, size: 10 })).toBe('image')
  })
  it('SVG queda rechazado (por file.type)', () => {
    expect(previewKind({ type: 'image/svg+xml', size: 10 })).toBe('none')
  })
  it('otros tipos y tipo vacio no tienen vista previa (no se decide por extension)', () => {
    expect(previewKind({ type: 'application/pdf', size: 10 })).toBe('none')
    expect(previewKind({ type: '', size: 10 })).toBe('none')
    expect(previewKind({ type: 'text/html', size: 10 })).toBe('none')
  })
  it('sobre 25 MB no hay vista previa', () => {
    expect(previewKind({ type: 'image/png', size: 25 * 1024 * 1024 })).toBe('image')
    expect(previewKind({ type: 'image/png', size: 25 * 1024 * 1024 + 1 })).toBe('too-big')
  })
  it('formatSize', () => {
    expect(formatSize(500)).toBe('500 B')
    expect(formatSize(2048)).toBe('2,0 KB')
  })
})

describe('contador de bytes UTF-8', () => {
  it('cuenta bytes, no caracteres', () => {
    expect(utf8Bytes('abc')).toBe(3)
    expect(utf8Bytes('ñ')).toBe(2)
    expect(utf8Bytes('😀')).toBe(4)
  })
  it('exceso sobre el limite', () => {
    expect(overBytes(utf8Bytes('ñ'.repeat(51)), 100)).toBe(2)
    expect(overBytes(100, 100)).toBe(0)
    expect(overBytes(10, 100)).toBe(0)
  })
})

describe('vista previa sin setState en efecto (D-4A-04)', () => {
  const src = readFileSync(join(__dirname, 'PublishWizard.tsx'), 'utf8')
  it('el object URL se crea y libera en el manejador y en el cleanup de desmontaje', () => {
    expect(src).not.toMatch(/useEffect\(\(\) => \{[^}]*setPreviewUrl/)
    expect(src).toContain('URL.createObjectURL')
    expect(src.match(/URL\.revokeObjectURL/g)?.length).toBe(2)
  })
})
