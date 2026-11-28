// Contexto de wallet MOCK para pruebas de componentes (SSR). No firma nada: sign siempre falla.
import type { WalletCtx } from '../wallet/walletContext'

export const MOCK_CONNECTED_ADDR = 'GCCSOCJFWQWUIILYPUNA3HX7MSQ5PR7EMOEWSMAMG7P7DQJQLODUR33E'

export function mockWallet(over: Partial<WalletCtx> = {}): WalletCtx {
  return {
    status: 'connected',
    address: MOCK_CONNECTED_ADDR,
    wrongNetwork: false,
    epoch: 1,
    accountChanged: false,
    balanceTick: 0,
    refreshBalance: () => {},
    connect: async () => {},
    disconnect: () => {},
    sign: async () => ({ ok: false, kind: 'wallet_error', message: 'mock' }),
    ...over,
  }
}
