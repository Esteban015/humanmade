// Pruebas en red de la configuracion (guia INC3 sec. 10.3 paso 4). Inyectables para tests.
import { rpc } from '@stellar/stellar-sdk'
import { INTERFACE_VERSION } from './deployed'
import { TESTNET_PASSPHRASE, type NetworkConfig } from './network'
import type { ConfigErrorKey } from './validate'
import { createLicenseRegistryClient } from '../contract'

export interface ProbeDeps {
  getNetworkPassphrase(): Promise<string>
  paymentToken(): Promise<string>
  interfaceVersion(): Promise<number>
}

export async function runNetworkChecks(cfg: NetworkConfig, deps: ProbeDeps): Promise<ConfigErrorKey[]> {
  try {
    const errors: ConfigErrorKey[] = []
    if ((await deps.getNetworkPassphrase()) !== TESTNET_PASSPHRASE) errors.push('config.err.network')
    if ((await deps.paymentToken()) !== cfg.sacId) errors.push('config.err.paymentToken')
    if ((await deps.interfaceVersion()) !== INTERFACE_VERSION) errors.push('config.err.interface')
    return errors
  } catch {
    return ['config.err.unreachable']
  }
}

/** Dependencias reales: solo con la config ya validada (rpcUrl y contractId no vienen de otro lado). */
export function realProbeDeps(cfg: NetworkConfig): ProbeDeps {
  const server = new rpc.Server(cfg.rpcUrl)
  const client = createLicenseRegistryClient()
  return {
    getNetworkPassphrase: async () => (await server.getNetwork()).passphrase,
    paymentToken: async () => (await client.payment_token()).result,
    interfaceVersion: async () => (await client.interface_version()).result,
  }
}
