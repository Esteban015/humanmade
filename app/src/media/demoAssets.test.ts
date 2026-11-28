import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { DEMO_ASSETS } from './bundledAssets'
import { parseDemoAssets, resolvePreview, type DemoAssets } from './demoAssets'

const raw = JSON.parse(readFileSync(join(process.cwd(), 'public', 'images', 'artworks', 'demo-assets.json'), 'utf8')) as Record<string, unknown>
const good = parseDemoAssets(raw) as DemoAssets
const ctx = (over: Partial<Parameters<typeof resolvePreview>[0]> = {}) => ({
  appNetwork: 'testnet',
  appContractId: DEPLOYED_CONTRACT_ID,
  workId: 3n,
  contentHash: good.originalSha256,
  assets: good,
  ...over,
})
const BACKSLASH = String.fromCharCode(92)

describe('parseDemoAssets (validacion estricta)', () => {
  it('acepta el JSON real y descarta claves desconocidas', () => {
    expect(good).not.toBeNull()
    expect(Object.keys(good).sort()).toEqual(['contractId', 'network', 'originalSha256', 'preview', 'previewSha256', 'workId'])
    expect(DEMO_ASSETS).toEqual(good)
  })
  it.each([
    ['null', null],
    ['array', []],
    ['red mainnet', { ...raw, network: 'mainnet' }],
    ['contractId invalido', { ...raw, contractId: 'GABC' }],
    ['workId cero', { ...raw, workId: 0 }],
    ['workId string', { ...raw, workId: '3' }],
    ['workId decimal', { ...raw, workId: 3.5 }],
    ['originalSha256 corto', { ...raw, originalSha256: 'abc' }],
    ['originalSha256 en mayusculas', { ...raw, originalSha256: String(raw.originalSha256).toUpperCase() }],
    ['previewSha256 ausente', { ...raw, previewSha256: undefined }],
    ['preview con ..', { ...raw, preview: '/images/artworks/../secret.webp' }],
    ['preview fuera de /images/artworks/', { ...raw, preview: '/images/hero/x.webp' }],
    ['preview no webp', { ...raw, preview: '/images/artworks/x.png' }],
    ['preview con //', { ...raw, preview: '/images/artworks//x.webp' }],
    ['preview con :', { ...raw, preview: '/images/artworks/a:b.webp' }],
    ['preview con ?', { ...raw, preview: '/images/artworks/x.webp?a=1' }],
    ['preview con #', { ...raw, preview: '/images/artworks/x.webp#a' }],
    ['preview con barra invertida', { ...raw, preview: '/images/artworks/a' + BACKSLASH + 'b.webp' }],
    ['preview sin prefijo', { ...raw, preview: 'evil.example/images/artworks/x.webp' }],
  ])('rechaza %s', (_n, input) => {
    expect(parseDemoAssets(input)).toBeNull()
  })
})

describe('resolvePreview (4 condiciones)', () => {
  it('con las 4 condiciones devuelve la imagen', () => {
    expect(resolvePreview(ctx())).toEqual({ src: good.preview })
    expect(resolvePreview(ctx({ contentHash: Uint8Array.from(Buffer.from(good.originalSha256, 'hex')) }))).toEqual({ src: good.preview })
  })
  it('red distinta de testnet: sin imagen', () => {
    expect(resolvePreview(ctx({ appNetwork: 'other' }))).toBeNull()
  })
  it('contractId distinto de la config: sin imagen', () => {
    expect(resolvePreview(ctx({ appContractId: 'C' + 'A'.repeat(55) }))).toBeNull()
    expect(resolvePreview(ctx({ appContractId: '' }))).toBeNull()
  })
  it('workId distinto de 3: sin imagen', () => {
    expect(resolvePreview(ctx({ workId: 2n }))).toBeNull()
    expect(resolvePreview(ctx({ workId: 4n }))).toBeNull()
  })
  it('content_hash distinto: sin imagen', () => {
    expect(resolvePreview(ctx({ contentHash: 'f'.repeat(64) }))).toBeNull()
  })
  it('previewSha256 NUNCA habilita la imagen', () => {
    expect(resolvePreview(ctx({ contentHash: good.previewSha256 }))).toBeNull()
  })
  it('sin assets validos: sin imagen', () => {
    expect(resolvePreview(ctx({ assets: null }))).toBeNull()
  })
})

function walk(d: string): string[] {
  return readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [f]))
}

describe('integridad de los recursos del kit', () => {
  it('sha256 del WebP === previewSha256', () => {
    const webp = readFileSync(join(process.cwd(), 'public', good.preview))
    expect(createHash('sha256').update(webp).digest('hex')).toBe(good.previewSha256)
  })
  it('el PNG original no esta en public/', () => {
    const name = String(raw.originalKitFilename)
    expect(name).toMatch(/\.png$/)
    expect(walk(join(process.cwd(), 'public'))).not.toContain(name)
    expect(existsSync(join(process.cwd(), 'public', name))).toBe(false)
  })
})
