import type { Page } from '@playwright/test'
import { ACCOUNTS, PASSPHRASE } from './env'

/**
 * Seam de wallet mock FIJADO por el orquestador (INC3-QA-01), solo con `vite --mode e2e`:
 *   window.__HM_TEST_WALLET__ = {
 *     installed: boolean, address?: string, networkPassphrase?: string,
 *     signBehavior: 'ok' | 'cancel' | 'error', onSign?: (xdr: string) => void,
 *   }
 * El adaptador lee el objeto en CADA llamada, asi que el test lo muta en caliente (cambio de cuenta o red).
 * - cancel -> {error:{code:-4,message:'The user rejected this request.'}}
 * - error  -> {error:{code:-1,message:'mock error'}}
 * - ok     -> {signedTxXdr: xdr, signerAddress: address}   (XDR SIN firmar; jamas valido en la red)
 * No hay claves. El adaptador no envia nada a la red en modo e2e (envio via window.__HM_TEST_RPC__, ver rpc-mock.ts).
 *
 * Para observar sin tocar el contrato del seam, este helper agrega al objeto:
 *   - onSign: guarda cada XDR recibido (signCount / signedXdrs);
 *   - un accessor de `installed` que cuenta las lecturas (= consultas del adaptador a la wallet; "touchCount").
 */
export type SignBehavior = 'ok' | 'cancel' | 'error'

export interface WalletMockOptions {
  installed?: boolean
  address?: string
  networkPassphrase?: string
  signBehavior?: SignBehavior
  /** W-07: firmante que devuelve la wallet mock; por defecto la direccion vigente. */
  signerAddress?: string
}

export const walletDefaults = {
  installed: true,
  address: ACCOUNTS.buyer as string,
  networkPassphrase: PASSPHRASE,
  signBehavior: 'ok' as SignBehavior,
}

export async function installWalletMock(page: Page, opts: WalletMockOptions = {}): Promise<void> {
  const initial = { ...walletDefaults, ...opts }
  await page.addInitScript((init) => {
    const w = window as unknown as Record<string, any>
    const signed: string[] = []
    let touches = 0
    let installed = init.installed
    const wallet: Record<string, unknown> = {
      address: init.address,
      networkPassphrase: init.networkPassphrase,
      signBehavior: init.signBehavior,
      onSign: (xdr: string) => { signed.push(xdr) },
    }
    Object.defineProperty(wallet, 'installed', {
      enumerable: true,
      get() { touches++; return installed },
      set(v: boolean) { installed = v },
    })
    w.__HM_TEST_WALLET__ = wallet
    w.__HM_TEST_WALLET_OBS__ = { signed, touches: () => touches, resetTouches: () => { touches = 0 } }
  }, initial)
}

/** Muta el seam en caliente (el adaptador lo relee en cada llamada). */
export async function setWallet(page: Page, patch: WalletMockOptions): Promise<void> {
  await page.evaluate((p) => Object.assign((window as any).__HM_TEST_WALLET__, p), patch)
}

export async function signCount(page: Page): Promise<number> {
  return page.evaluate(() => (window as any).__HM_TEST_WALLET_OBS__?.signed.length ?? 0)
}
export async function signedXdrs(page: Page): Promise<string[]> {
  return page.evaluate(() => [...((window as any).__HM_TEST_WALLET_OBS__?.signed ?? [])])
}
/** Cuantas veces el adaptador consulto la wallet (lecturas de `installed`). 0 = no la toco. */
export async function touchCount(page: Page): Promise<number> {
  return page.evaluate(() => (window as any).__HM_TEST_WALLET_OBS__?.touches() ?? 0)
}
