// Vista previa de la obra de demostracion (INC4A-UX-SPEC 4.2 y 4.5). Funciones puras y fail-closed:
// ante cualquier duda no hay imagen y la UI muestra el fallback accesible.
import { bytesToHex } from '../lib/hex'

/** Subconjunto validado de demo-assets.json. Las claves desconocidas se ignoran y nunca se renderizan. */
export interface DemoAssets {
  network: 'testnet'
  contractId: string
  workId: number
  /** Hash del contenido ORIGINAL registrado on-chain (es el unico contra el que se compara). */
  originalSha256: string
  /** Hash del WebP derivado: solo para el test de integridad; NUNCA habilita la vista previa. */
  previewSha256: string
  preview: string
}

const HEX64 = /^[0-9a-f]{64}$/
const CONTRACT_ID = /^C[A-Z2-7]{55}$/
const PREVIEW_PATH = /^\/images\/artworks\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+\.webp$/

function isSafePreviewPath(p: unknown): p is string {
  if (typeof p !== 'string') return false
  if (!p.startsWith('/images/artworks/') || !p.endsWith('.webp')) return false
  if (p.includes('..') || p.includes('//') || p.includes(String.fromCharCode(92)) || p.includes(':') || p.includes('?') || p.includes('#')) return false
  return PREVIEW_PATH.test(p)
}

/** Validacion estricta (4.5). Devuelve null ante cualquier campo ausente o invalido. */
export function parseDemoAssets(raw: unknown): DemoAssets | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  if (o.network !== 'testnet') return null
  if (typeof o.contractId !== 'string' || !CONTRACT_ID.test(o.contractId)) return null
  if (typeof o.workId !== 'number' || !Number.isSafeInteger(o.workId) || o.workId <= 0) return null
  if (typeof o.originalSha256 !== 'string' || !HEX64.test(o.originalSha256)) return null
  if (typeof o.previewSha256 !== 'string' || !HEX64.test(o.previewSha256)) return null
  if (!isSafePreviewPath(o.preview)) return null
  return {
    network: 'testnet',
    contractId: o.contractId,
    workId: o.workId,
    originalSha256: o.originalSha256,
    previewSha256: o.previewSha256,
    preview: o.preview,
  }
}

export interface PreviewContext {
  /** Red de la app segun la config validada. */
  appNetwork: string
  /** contractId de la config validada. */
  appContractId: string
  /** Datos on-chain de la obra. */
  workId: bigint
  contentHash: Uint8Array | string
  /** Assets ya validados con parseDemoAssets (o null si no validaron). */
  assets: DemoAssets | null
}

/**
 * Devuelve la imagen solo si se cumplen las cuatro condiciones: red testnet (app y assets), contractId de la
 * config === assets, workId === assets.workId y content_hash on-chain === originalSha256. No compara con previewSha256.
 */
export function resolvePreview(ctx: PreviewContext): { src: string } | null {
  const a = ctx.assets
  if (!a) return null
  if (ctx.appNetwork !== 'testnet' || a.network !== 'testnet') return null
  if (!ctx.appContractId || ctx.appContractId !== a.contractId) return null
  if (ctx.workId !== BigInt(a.workId)) return null
  const hex = (typeof ctx.contentHash === 'string' ? ctx.contentHash : bytesToHex(ctx.contentHash)).toLowerCase()
  if (hex !== a.originalSha256) return null
  return { src: a.preview }
}
