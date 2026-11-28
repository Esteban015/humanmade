// Estado de wallet de la app. No toca la wallet al cargar (SEC 5.3): solo tras el gesto "Conectar".
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { TESTNET_PASSPHRASE } from '../config/network'
import { isSameAccount } from '../hooks/balanceRefresh'
import * as adapter from './adapter'
import type { SignResult } from './adapter'
import { WalletContext, type WalletCtx, type WalletStatus } from './walletContext'

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>('disconnected')
  const [address, setAddress] = useState<string | null>(null)
  const [wrongNetwork, setWrongNetwork] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [balanceTick, setBalanceTick] = useState(0)
  const [accountChanged, setAccountChanged] = useState(false)
  const addrRef = useRef<string | null>(null)
  const netRef = useRef(false)
  const stopRef = useRef<(() => void) | null>(null)

  useEffect(() => () => stopRef.current?.(), [])

  const startWatch = useCallback(() => {
    stopRef.current?.()
    stopRef.current = adapter.watch((c) => {
      const wrong = c.networkPassphrase !== TESTNET_PASSPHRASE
      const nextAddr = c.address || null
      if (nextAddr !== addrRef.current) {
        addrRef.current = nextAddr
        setAddress(nextAddr)
        setStatus(nextAddr ? 'connected' : 'disconnected')
        setAccountChanged(nextAddr !== null)
        setEpoch((n) => n + 1)
      }
      if (wrong !== netRef.current) {
        netRef.current = wrong
        setWrongNetwork(wrong)
        setEpoch((n) => n + 1)
      }
    })
  }, [])

  const connect = useCallback(async () => {
    setStatus('connecting')
    setAccountChanged(false)
    const r = await adapter.connect()
    if (!r.ok) {
      setStatus(r.kind === 'not_installed' ? 'not_installed' : r.kind === 'denied' ? 'denied' : 'error')
      return
    }
    const net = await adapter.getNetworkPassphrase()
    const wrong = net !== TESTNET_PASSPHRASE
    addrRef.current = r.address
    netRef.current = wrong
    setAddress(r.address)
    setWrongNetwork(wrong)
    setStatus('connected')
    setEpoch((n) => n + 1)
    startWatch()
  }, [startWatch])

  const disconnect = useCallback(() => {
    stopRef.current?.()
    stopRef.current = null
    adapter.disconnect()
    addrRef.current = null
    netRef.current = false
    setAddress(null)
    setWrongNetwork(false)
    setAccountChanged(false)
    setStatus('disconnected')
    setEpoch((n) => n + 1)
  }, [])

  const refreshBalance = useCallback((forAddress?: string) => {
    if (isSameAccount(forAddress, addrRef.current)) setBalanceTick((n) => n + 1)
  }, [])

  const sign = useCallback(async (xdr: string): Promise<SignResult> => {
    const a = addrRef.current
    if (!a) return { ok: false, kind: 'wallet_error', message: 'not connected' }
    if (netRef.current) return { ok: false, kind: 'wrong_network', message: 'wrong network' }
    return adapter.sign(xdr, { address: a })
  }, [])

  const value = useMemo<WalletCtx>(
    () => ({ status, address, wrongNetwork, epoch, accountChanged, balanceTick, refreshBalance, connect, disconnect, sign }),
    [status, address, wrongNetwork, epoch, accountChanged, balanceTick, refreshBalance, connect, disconnect, sign],
  )
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}

