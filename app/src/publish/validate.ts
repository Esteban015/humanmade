// Validacion de los datos de la obra en BYTES UTF-8 (CONTRACT-INTERFACE sec. 5.1: titulo <= 100 bytes, descripcion <= 280).
import type { TextKey } from '../i18n'

export const TITLE_MAX_BYTES = 100
export const DESCRIPTION_MAX_BYTES = 280
/** Tamano maximo del archivo que se hashea en el navegador (se lee entero en memoria). */
export const MAX_FILE_BYTES = 256 * 1024 * 1024

const enc = new TextEncoder()
export const utf8Bytes = (s: string): number => enc.encode(s).length

export interface WorkFieldErrors {
  title?: TextKey
  description?: TextKey
}

export function validateWorkFields(title: string, description: string): WorkFieldErrors {
  const e: WorkFieldErrors = {}
  if (title.trim().length === 0) e.title = 'pub.err.titleEmpty'
  else if (utf8Bytes(title) > TITLE_MAX_BYTES) e.title = 'pub.err.titleTooLong'
  if (utf8Bytes(description) > DESCRIPTION_MAX_BYTES) e.description = 'pub.err.descTooLong'
  return e
}
