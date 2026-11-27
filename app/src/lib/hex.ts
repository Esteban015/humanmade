export function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

export async function sha256Hex(data: Uint8Array): Promise<string> {
  const copy = new Uint8Array(data) // ArrayBuffer propio (evita SharedArrayBuffer en tipos)
  return bytesToHex(new Uint8Array(await crypto.subtle.digest('SHA-256', copy)))
}

export function shortAddress(addr: string): string {
  return addr.length > 14 ? `${addr.slice(0, 6)}…${addr.slice(-6)}` : addr
}

export function formatUnixSeconds(secs: bigint): string {
  // Fecha UTC legible; los timestamps del contrato son segundos Unix (u64).
  const d = new Date(Number(secs) * 1000)
  return Number.isNaN(d.getTime()) ? String(secs) : d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'
}

/** Hex (64 chars minusculas u otro largo par) a bytes. Lanza si el formato es invalido. */
export function hexToBytesStrict(hex: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})+$/.test(hex)) throw new Error('invalid hex')
  return Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16)))
}
