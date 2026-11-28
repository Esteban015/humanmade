// Contexto de wallet (separado del Provider para cumplir react-refresh/only-export-components).
import { createContext, useContext } from 'react'
import type { SignResult } from './adapter'

export type WalletStatus = 'disconnected' | 'connecting' | 'connected' | 'not_installed' | 'denied' | 'error'

export interface WalletCtx {
  status: WalletStatus
  address: string | null
  wrongNetwork: boolean
  /** Sube cada vez que cambia la cuenta o la red: invalida flujos en curso. */
  epoch: number
  /** Sube al pedir refrescar el saldo (tx confirmada): invalida solo la lectura del saldo, no los flujos. */
  balanceTick: number
  /** true si la ultima novedad fue un cambio de cuenta (para avisar). */
  accountChanged: boolean
  /** Pide releer el saldo tras una tx confirmada. Con `forAddress`, se ignora si la cuenta conectada ya es otra. */
  refreshBalance: (forAddress?: string) => void
  connect: () => Promise<void>
  disconnect: () => void
  /** Firma con la cuenta conectada; rechaza si la red no es testnet. */
  sign: (xdr: string) => Promise<SignResult>
}

const noop = async () => {}
const DEFAULT: WalletCtx = {
  status: 'disconnected',
  address: null,
  wrongNetwork: false,
  epoch: 0,
  accountChanged: false,
  balanceTick: 0,
  refreshBalance: () => {},
  connect: noop,
  disconnect: () => {},
  sign: async () => ({ ok: false, kind: 'wallet_error', message: 'no wallet' }),
}

export const WalletContext = createContext<WalletCtx>(DEFAULT)
export const useWallet = () => useContext(WalletContext)

