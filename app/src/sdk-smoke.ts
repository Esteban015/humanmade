// Smoke de compatibilidad: fuerza que el build incluya ambos SDK (Vite 8 / Node 25).
// No es funcionalidad de negocio; se retira cuando existan wallet.ts y el cliente del contrato.
import { rpc } from '@stellar/stellar-sdk'
import { StellarWalletsKit } from '@creit.tech/stellar-wallets-kit'

export const sdkSmoke = {
  rpcServer: typeof rpc.Server,
  walletsKit: typeof StellarWalletsKit,
}
