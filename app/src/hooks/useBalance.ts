import { useEffect, useState } from 'react'
import { AccountMissingError, getPurchasePort } from '../purchase/port'

export type BalanceState = { kind: 'ok'; value: bigint } | { kind: 'noAccount' } | { kind: 'unknown' }

const UNKNOWN: BalanceState = { kind: 'unknown' }

/** Saldo XLM del SAC por simulacion (solo lectura). `noAccount` = la cuenta no existe en testnet (DEF-BAL-1). */
export function useBalance(address: string | null, enabled: boolean, epoch: number): BalanceState {
  const [state, setState] = useState<{ id: string; value: BalanceState } | null>(null)
  const id = `${address}:${epoch}`
  useEffect(() => {
    if (!address || !enabled) return
    let cancelled = false
    getPurchasePort()
      .balance(address)
      .then(
        (v) => !cancelled && setState({ id, value: { kind: 'ok', value: v } }),
        (e) => !cancelled && setState({ id, value: e instanceof AccountMissingError ? { kind: 'noAccount' } : UNKNOWN }),
      )
    return () => {
      cancelled = true
    }
  }, [address, enabled, id])
  return state && state.id === id ? state.value : UNKNOWN
}
