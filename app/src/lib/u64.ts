// Validador unico de ids u64 de rutas (guia INC3 sec. 11). Devuelve bigint, nunca number.
const U64_MAX = 18446744073709551615n

export function parseU64Id(raw: string): bigint | null {
  if (typeof raw !== 'string' || !/^[1-9][0-9]{0,19}$/.test(raw)) return null
  const n = BigInt(raw)
  return n <= U64_MAX ? n : null
}
