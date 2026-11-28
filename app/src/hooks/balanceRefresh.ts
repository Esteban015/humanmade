// Logica pura (sin React) del refresco del saldo del encabezado (BUG-UI-01). Se prueba con dobles MOCK.
import { AccountMissingError } from '../purchase/port'

export type BalanceState = { kind: 'ok'; value: bigint } | { kind: 'noAccount' } | { kind: 'unknown' }

/** Espera del unico reintento acotado si el RPC aun devuelve el saldo anterior tras una tx confirmada. */
export const BALANCE_RETRY_MS = 2500

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/**
 * Envuelve el `emit` de un flujo on-chain: al llegar `confirmed` (SUCCESS verificado) pide refrescar el saldo.
 * Fallo, cancelacion y estado desconocido NO refrescan (no hubo cambio confirmado).
 */
export function refreshOnConfirmed<S extends { s: string }>(emit: (s: S) => void, refresh: () => void): (s: S) => void {
  return (s) => {
    emit(s)
    if (s.s === 'confirmed') refresh()
  }
}

/** Solo se invalida el saldo si la cuenta que inicio la tx sigue siendo la conectada. */
export const isSameAccount = (forAddress: string | undefined, current: string | null): boolean => forAddress === undefined || forAddress === current

async function readState(read: (a: string) => Promise<bigint>, address: string): Promise<BalanceState> {
  try {
    return { kind: 'ok', value: await read(address) }
  } catch (e) {
    return e instanceof AccountMissingError ? { kind: 'noAccount' } : { kind: 'unknown' }
  }
}

export interface LoadBalanceOpts {
  /** Saldo mostrado hasta ahora para esta cuenta: si la lectura lo repite tras una tx, se reintenta UNA vez. */
  previous?: bigint | null
  /** false si cambio la cuenta/red o se desmonto: la respuesta se descarta (race). */
  isCurrent: () => boolean
  publish: (s: BalanceState) => void
  sleep?: (ms: number) => Promise<void>
  retryMs?: number
}

/** Lee el saldo de `address` y lo publica solo mientras `isCurrent()`. Maximo 2 lecturas (1 reintento). */
export async function loadBalance(read: (a: string) => Promise<bigint>, address: string, o: LoadBalanceOpts): Promise<void> {
  const first = await readState(read, address)
  if (!o.isCurrent()) return
  o.publish(first)
  const prev = o.previous ?? null
  if (prev === null || first.kind !== 'ok' || first.value !== prev) return
  await (o.sleep ?? defaultSleep)(o.retryMs ?? BALANCE_RETRY_MS)
  if (!o.isCurrent()) return
  const second = await readState(read, address)
  if (!o.isCurrent()) return
  if (second.kind === 'ok') o.publish(second)
}
