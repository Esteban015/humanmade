import { useEffect, useRef, useState } from 'react'
import { getPurchasePort } from '../purchase/port'
import { loadBalance, type BalanceState } from './balanceRefresh'

export type { BalanceState }

const UNKNOWN: BalanceState = { kind: 'unknown' }

/**
 * Saldo XLM del SAC por simulacion (solo lectura). `noAccount` = la cuenta no existe en testnet (DEF-BAL-1).
 * Se vuelve a pedir al cambiar cuenta/red (`epoch`) o tras una tx confirmada (`tick`, BUG-UI-01). Las respuestas de
 * una cuenta/epoch/tick anterior se descartan: nunca se muestra el saldo de otra cuenta.
 */
export function useBalance(address: string | null, enabled: boolean, epoch: number, tick = 0): BalanceState {
  const [state, setState] = useState<{ id: string; value: BalanceState } | null>(null)
  const last = useRef<{ address: string; value: bigint } | null>(null)
  const id = `${address}:${epoch}`
  useEffect(() => {
    if (!address || !enabled) return
    let cancelled = false
    const prev = last.current && last.current.address === address ? last.current.value : null
    void loadBalance((a) => getPurchasePort().balance(a), address, {
      previous: tick > 0 ? prev : null, // reintento acotado solo en refrescos posteriores a una tx
      isCurrent: () => !cancelled,
      publish: (v) => {
        if (v.kind === 'ok') last.current = { address, value: v.value }
        setState({ id, value: v })
      },
    })
    return () => {
      cancelled = true
    }
  }, [address, enabled, id, tick])
  return state && state.id === id ? state.value : UNKNOWN
}
