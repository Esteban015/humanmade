import { es } from './es'

export type TextKey = keyof typeof es
export type TextParams = Record<string, string | number | bigint>

/** Devuelve el texto en espanol. Siempre string (nunca HTML); los parametros se interpolan como texto. */
export function t(key: TextKey, params?: TextParams): string {
  const raw: string = es[key]
  if (!params) return raw
  return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m))
}
