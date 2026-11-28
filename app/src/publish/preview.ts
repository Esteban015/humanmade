// Vista previa local del archivo (INC4A-UX-SPEC 6): solo por file.type (nunca por extension) y solo imagenes raster.
// SVG queda excluido a proposito (puede contener scripts). Sin vista previa sobre 25 MB.
export const PREVIEW_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
export const PREVIEW_MAX_BYTES = 25 * 1024 * 1024

export type PreviewKind = 'image' | 'none' | 'too-big'

export function previewKind(file: { type: string; size: number }): PreviewKind {
  if (!PREVIEW_TYPES.includes(file.type)) return 'none'
  return file.size > PREVIEW_MAX_BYTES ? 'too-big' : 'image'
}

/** Bytes de exceso sobre el limite (0 si no se supera). Usa bytes UTF-8, no .length. */
export const overBytes = (used: number, max: number): number => Math.max(0, used - max)

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`
}
