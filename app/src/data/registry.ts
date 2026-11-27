// Capa de lectura del contrato (solo simulacion; sin wallet ni firma). Recibe un cliente minimo inyectable
// para poder testear con mocks identificados como tales.
import { rpc, type xdr } from '@stellar/stellar-sdk'
import type { Listing } from '../contract'
import { getValidatedConfig } from '../config'
import { classifyContractError } from '../purchase/classifyError'

export const PAGE_SIZE = 20
/** Maximo de ventanas de ids por carga para no encadenar RPC sin fin cuando hay huecos. */
const MAX_WINDOWS_PER_LOAD = 5

export interface Sim<T> {
  result: T
  /** Presente en el AssembledTransaction real: permite recuperar el codigo si el cliente generado lo pierde. */
  simulationData?: { result?: { retval?: xdr.ScVal } }
  /** Respuesta de la simulacion del AssembledTransaction real: si fallo, trae `error` y `events` decodificados. */
  simulation?: unknown
}
interface ResultLike<T> {
  isOk(): boolean
  unwrap(): T
  unwrapErr(): { message: string }
}

/** Subconjunto del cliente generado que usa la UI de lectura. */
export interface ReadClient {
  list_listings(args: { start: bigint; limit: number }): Promise<Sim<Listing[]>>
  work_count(): Promise<Sim<bigint>>
  get_listing(args: { work_id: bigint }): Promise<Sim<ResultLike<Listing>>>
}

export interface ListingsPage {
  items: Listing[]
  /** Proximo work id desde el que consultar. */
  next: bigint
  total: bigint
  done: boolean
}

/**
 * list_listings(start, limit) pagina por ventanas de WORK ID: devuelve solo listados y puede dar paginas con
 * huecos o vacias (guia sec. 3). Se avanza start += limit pedido hasta start > work_count().
 */
export async function loadListingsPage(client: ReadClient, start: bigint = 1n): Promise<ListingsPage> {
  const total = (await client.work_count()).result
  let cursor = start < 1n ? 1n : start
  let items: Listing[] = []
  for (let i = 0; i < MAX_WINDOWS_PER_LOAD && cursor <= total; i++) {
    const res = (await client.list_listings({ start: cursor, limit: PAGE_SIZE })).result
    cursor += BigInt(PAGE_SIZE)
    if (res.length > 0) {
      items = res
      break
    }
  }
  return { items, next: cursor, total, done: cursor > total }
}

// Nombres del enum Error del contrato por codigo (verificado contra el binding en tests).
export const CONTRACT_ERROR_NAMES: Record<number, string> = {
  1: 'WorkNotFound',
  2: 'LicenseNotFound',
  3: 'DuplicateContent',
  4: 'InvalidPrice',
  5: 'ConsentRequired',
  6: 'NotOwner',
  7: 'NotPublished',
  8: 'WorkInactive',
  9: 'SelfPurchase',
  10: 'VersionMismatch',
  11: 'PriceMismatch',
  12: 'TermsHashMismatch',
  13: 'AlreadyLicensed',
  14: 'InvalidInput',
  15: 'TooManyVersions',
  16: 'VersionNotFound',
  17: 'StaleVersion',
}

export function contractErrorCode(name: string): number | null {
  for (const [code, n] of Object.entries(CONTRACT_ERROR_NAMES)) if (n === name) return Number(code)
  return null
}

/** Ids contra los que se decide el emisor del error (contrato HumanMade y SAC). */
export interface ErrorIds {
  contractId: string
  sacId: string
}

function configIds(): ErrorIds | null {
  try {
    const c = getValidatedConfig()
    return { contractId: c.contractId, sacId: c.sacId }
  } catch {
    return null
  }
}

/**
 * Cuando el contrato devuelve un Err, la simulacion FALLA (rpc.Api.isSimulationError) y no hay retval
 * (verificado contra testnet con get_license(999999): error "HostError: Error(Contract, #2)" + eventos
 * diagnosticos). El codigo se recupera con el MISMO classifyContractError de compra: decide por el emisor del
 * primer evento `error`; si no es HumanMade o no se distingue, devuelve null (resultado generico).
 */
export function errorCodeFromSim(sim: { simulation?: unknown; simulationData?: { result?: { retval?: xdr.ScVal } } }, ids: ErrorIds | null = configIds()): number | null {
  try {
    const s = sim.simulation as rpc.Api.SimulateTransactionResponse | undefined
    if (s && ids && rpc.Api.isSimulationError(s)) {
      const cls = classifyContractError(s.events, ids.sacId, ids.contractId)
      return cls.kind === 'humanmade' ? cls.code : null
    }
    // Fallback documentado: algunas versiones del cliente exponen el Err como retval (scvError).
    const rv = sim.simulationData?.result?.retval
    if (rv && rv.type === 'scvError' && rv.error.type === 'sceContract') return rv.error.contractCode
  } catch {
    /* sin codigo recuperable */
  }
  return null
}

/** Codigo y nombre del error de una lectura que devolvio Err. */
export function resolveContractError(message: string, sim: Parameters<typeof errorCodeFromSim>[0], ids?: ErrorIds | null): { code: number | null; name: string } {
  const code = contractErrorCode(message) ?? errorCodeFromSim(sim, ids === undefined ? configIds() : ids)
  return { code, name: message || (code !== null ? (CONTRACT_ERROR_NAMES[code] ?? '') : '') }
}

export type ListingLoad =
  | { status: 'ok'; listing: Listing }
  | { status: 'contract-error'; code: number | null; name: string }
  | { status: 'error' }

export async function loadListing(client: ReadClient, workId: bigint): Promise<ListingLoad> {
  try {
    const sim = await client.get_listing({ work_id: workId })
    const r = sim.result
    if (r.isOk()) return { status: 'ok', listing: r.unwrap() }
    return { status: 'contract-error', ...resolveContractError(r.unwrapErr().message, sim) }
  } catch {
    return { status: 'error' }
  }
}
