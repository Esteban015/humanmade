// Punto de entrada del cliente tipado del contrato LicenseRegistry (v0.2.1, interface_version 2). Solo testnet.
// Los bindings de ./src se generan con scripts/stellar/gen-bindings.sh; no editar a mano.
// I2-SEC-06 (guia INC3 sec. 10.4): contractId y rpcUrl salen SOLO de la config validada; no hay overrides.
import { Client } from './src/index'
import { TESTNET_PASSPHRASE } from '../config/network'
import { getValidatedConfig } from '../config'

export * from './src/index'

export function createLicenseRegistryClient(
  opts: { publicKey?: string; signTransaction?: ConstructorParameters<typeof Client>[0]['signTransaction'] } = {},
): Client {
  const cfg = getValidatedConfig()
  return new Client({
    contractId: cfg.contractId,
    networkPassphrase: TESTNET_PASSPHRASE,
    rpcUrl: cfg.rpcUrl,
    publicKey: opts.publicKey,
    signTransaction: opts.signTransaction,
  })
}
