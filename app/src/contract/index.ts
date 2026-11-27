// Punto de entrada del cliente tipado del contrato LicenseRegistry (v0.2.1, interface_version 2). Solo testnet.
// Los bindings de ./src se generan con scripts/stellar/gen-bindings.sh; no editar a mano.
import { Client } from './src/index'
import { TESTNET_PASSPHRASE } from '../config/network'

export * from './src/index'

// Contract id desplegado en testnet (publico). Ver docs/deployment/CONTRACTS.md.
export const TESTNET_CONTRACT_ID = 'CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV'
export const TESTNET_RPC_URL = 'https://soroban-testnet.stellar.org/'

export function createLicenseRegistryClient(
  opts: { contractId?: string; rpcUrl?: string; publicKey?: string; signTransaction?: ConstructorParameters<typeof Client>[0]['signTransaction'] } = {},
): Client {
  return new Client({
    contractId: opts.contractId ?? TESTNET_CONTRACT_ID,
    networkPassphrase: TESTNET_PASSPHRASE,
    rpcUrl: opts.rpcUrl ?? TESTNET_RPC_URL,
    publicKey: opts.publicKey,
    signTransaction: opts.signTransaction,
  })
}
