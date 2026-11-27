// Stroops -> XLM con aritmetica bigint (sin floats). 1 XLM = 10_000_000 stroops.
const STROOPS_PER_XLM = 10_000_000n

/** 100000000n -> "10"; 5000000n -> "0,5"; 39999900n -> "3,99999". Separador decimal: coma. */
export function formatXlm(stroops: bigint): string {
  const neg = stroops < 0n
  const abs = neg ? -stroops : stroops
  const whole = abs / STROOPS_PER_XLM
  const frac = (abs % STROOPS_PER_XLM).toString().padStart(7, '0').replace(/0+$/, '')
  const body = frac ? `${whole.toString()},${frac}` : whole.toString()
  return neg ? `-${body}` : body
}

/** Precio maximo aceptado en la UI: 1.000.000 XLM (tope razonable de demostracion en testnet). */
export const MAX_PRICE_STROOPS = 1_000_000n * STROOPS_PER_XLM

export type ParsedXlm = { ok: true; stroops: bigint } | { ok: false; reason: 'format' | 'zero' | 'max' }

/**
 * "10" / "0,5" / "3.99999" -> stroops (bigint). Hasta 7 decimales, sin signo, sin exponente, sin floats.
 * Rechaza vacio, formato invalido, cero y mas del maximo.
 */
export function parseXlmToStroops(input: string): ParsedXlm {
  const m = /^(\d{1,13})(?:[.,](\d{1,7}))?$/.exec(input.trim())
  if (!m) return { ok: false, reason: 'format' }
  const stroops = BigInt(m[1]) * STROOPS_PER_XLM + BigInt((m[2] ?? '').padEnd(7, '0') || '0')
  if (stroops <= 0n) return { ok: false, reason: 'zero' }
  if (stroops > MAX_PRICE_STROOPS) return { ok: false, reason: 'max' }
  return { ok: true, stroops }
}
