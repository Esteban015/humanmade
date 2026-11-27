// SHA-256 del archivo en el navegador. El archivo NO se sube ni se envia a ningun lado: solo se leen sus bytes
// localmente y se calcula el digest con crypto.subtle.
import { sha256Hex } from '../lib/hex'

export async function hashFile(file: Blob): Promise<string> {
  return sha256Hex(new Uint8Array(await file.arrayBuffer()))
}
