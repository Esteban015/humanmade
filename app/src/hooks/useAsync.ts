import { useCallback, useEffect, useRef, useState } from 'react'

export type AsyncState<T> = { status: 'loading' } | { status: 'ok'; data: T } | { status: 'error'; error: unknown }

/** Ejecuta fn al montar y cada vez que cambia `key`. reload() reintenta. Ignora resultados obsoletos. */
export function useAsync<T>(fn: () => Promise<T>, key: string): { state: AsyncState<T>; reload: () => void } {
  const [nonce, setNonce] = useState(0)
  const fullKey = `${key}#${nonce}`
  const [settled, setSettled] = useState<{ key: string; state: AsyncState<T> } | null>(null)
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })

  useEffect(() => {
    let cancelled = false
    fnRef.current().then(
      (data) => !cancelled && setSettled({ key: fullKey, state: { status: 'ok', data } }),
      (error) => !cancelled && setSettled({ key: fullKey, state: { status: 'error', error } }),
    )
    return () => {
      cancelled = true
    }
  }, [fullKey])

  // El estado se deriva: un resultado de otra clave cuenta como "cargando".
  const state: AsyncState<T> = settled && settled.key === fullKey ? settled.state : { status: 'loading' }
  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { state, reload }
}
