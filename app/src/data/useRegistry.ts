import { createLicenseRegistryClient } from '../contract'
import type { ReadClient } from './registry'

let client: ReadClient | null = null

/** Cliente de solo lectura (sin publicKey ni firma), creado con la config validada. */
export function getReadClient(): ReadClient {
  client ??= createLicenseRegistryClient() as unknown as ReadClient
  return client
}
