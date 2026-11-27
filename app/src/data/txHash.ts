// Hash de la tx de una compra. El contrato NO guarda el hash (la licencia guarda `ledger` y `purchased_at`), asi que
// solo se muestra cuando se puede VERIFICAR (INC3-FE-03, CONTRACT-INTERFACE sec. 10.4):
//  (a) hash persistido en este navegador al confirmar la compra, comprobado con getTransaction (SUCCESS y
//      ledger == License.ledger); o
//  (b) evento `license_purchased` de getEvents filtrado por el contrato, work_id y buyer, en el ledger exacto de la
//      licencia, con license_id coincidente.
// Fuera de la retencion del RPC (~7 dias) el hash no esta disponible: la UI muestra ledger + enlaces de cuenta/contrato.
import { rpc, scValToNative } from '@stellar/stellar-sdk'
import { createLicenseRegistryClient, type License } from '../contract'
import { getValidatedConfig } from '../config'
import { E2E, testRpc } from '../wallet/testSeam'
import { loadConfirmedHash, type KeyValueStore } from '../purchase/pending'

export type HashLookup =
  | { status: 'verified'; hash: string; source: 'local' | 'event'; mock?: boolean }
  | { status: 'unavailable'; reason: 'out-of-retention' | 'not-found' | 'error' }

export type EventSearch = { kind: 'found'; hash: string } | { kind: 'none' } | { kind: 'out-of-retention' }

export interface HashDeps {
  /** true solo en el seam e2e: el hash devuelto es un dato MOCK y la UI lo rotula. */
  mock?: boolean
  store: KeyValueStore | null
  getTransaction(hash: string): Promise<{ status: 'SUCCESS' | 'FAILED' | 'NOT_FOUND'; ledger?: number }>
  findPurchaseEvent(license: License): Promise<EventSearch>
}

export async function resolveLicenseHash(license: License, d: HashDeps): Promise<HashLookup> {
  // (a) hash local verificado con getTransaction. Un fallo de red aqui cae a (b), nunca muestra un hash sin verificar.
  const local = loadConfirmedHash(d.store, license.id)
  if (local && local.buyer === license.buyer) {
    try {
      const st = await d.getTransaction(local.hash)
      if (st.status === 'SUCCESS' && st.ledger === license.ledger) return { status: 'verified', hash: local.hash, source: 'local' }
    } catch {
      /* se intenta (b) */
    }
  }
  // (b) evento license_purchased
  try {
    const ev = await d.findPurchaseEvent(license)
    if (ev.kind === 'found') return { status: 'verified', hash: ev.hash, source: 'event', mock: d.mock }
    return { status: 'unavailable', reason: ev.kind === 'none' ? 'not-found' : 'out-of-retention' }
  } catch {
    return { status: 'unavailable', reason: 'error' }
  }
}

const RANGE_ERR = /range|retention|older|too old|before|startLedger/i

/** Busca el evento en el ledger exacto de la licencia. Lanza solo por errores de red no clasificables. */
export async function findPurchaseEventRpc(
  server: Pick<rpc.Server, 'getHealth' | 'getEvents'>,
  contractId: string,
  topicFilter: string[],
  license: License,
): Promise<EventSearch> {
  try {
    const health = await server.getHealth()
    if (license.ledger < health.oldestLedger) return { kind: 'out-of-retention' }
  } catch {
    /* getHealth es una optimizacion; getEvents decide */
  }
  let res
  try {
    res = await server.getEvents({
      startLedger: license.ledger,
      endLedger: license.ledger + 1,
      filters: [{ type: 'contract', contractIds: [contractId], topics: [topicFilter] }],
      limit: 20,
    })
  } catch (e) {
    if (RANGE_ERR.test(e instanceof Error ? e.message : String(e))) return { kind: 'out-of-retention' }
    throw e
  }
  if (license.ledger < res.oldestLedger) return { kind: 'out-of-retention' }
  for (const ev of res.events) {
    if (ev.ledger !== license.ledger || !/^[0-9a-f]{64}$/i.test(ev.txHash)) continue
    if (ev.contractId && ev.contractId.contractId() !== contractId) continue
    try {
      const data = scValToNative(ev.value) as { license_id?: bigint | number | string }
      if (data.license_id !== undefined && BigInt(data.license_id) === license.id) return { kind: 'found', hash: ev.txHash.toLowerCase() }
    } catch {
      /* evento con otra forma: se ignora */
    }
  }
  return { kind: 'none' }
}

export function realHashDeps(store: KeyValueStore | null): HashDeps {
  const cfg = getValidatedConfig()
  const server = new rpc.Server(cfg.rpcUrl)
  const client = createLicenseRegistryClient()
  return {
    store,
    async getTransaction(hash) {
      const r = await server.getTransaction(hash)
      return { status: r.status as 'SUCCESS' | 'FAILED' | 'NOT_FOUND', ledger: 'ledger' in r ? r.ledger : undefined }
    },
    findPurchaseEvent: (license) =>
      findPurchaseEventRpc(server, cfg.contractId, client.licensePurchasedEventFilter({ work_id: license.work_id, buyer: license.buyer }), license),
  }
}

/**
 * En modo e2e SIN seam `licenseHash` se usa la lectura real (passthrough). Con el seam, el resultado es MOCK y la UI
 * lo rotula. En produccion `E2E` es false y esta rama se elimina del bundle.
 */
export function hashDepsForApp(store: KeyValueStore | null): HashDeps {
  if (E2E && testRpc().licenseHash) {
    const m = testRpc().licenseHash!
    return {
      mock: true,
      store: null,
      getTransaction: async () => ({ status: 'NOT_FOUND' }),
      findPurchaseEvent: async () => {
        if (m.status === 'error') throw new Error('mock')
        if (m.status === 'out_of_retention') return { kind: 'out-of-retention' }
        return { kind: 'found', hash: m.hash ?? 'b'.repeat(64) }
      },
    }
  }
  return realHashDeps(store)
}
