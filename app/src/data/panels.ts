// Capa de lectura de los paneles (comprador, creador) y de la verificacion publica de licencias.
// Solo simulaciones del contrato (sin wallet ni firma). Paginacion por posicion con MAX_PAGE = 20 (guia INC3 sec. 3).
import type { License, TermsVersion, Work } from '../contract'
import { resolveContractError, type Sim } from './registry'

export const MAX_PAGE = 20
/** Tope de ids por lista y por carga (evita encadenar RPC sin fin). Si se alcanza, la UI avisa que es parcial. */
export const MAX_ITEMS = 100

interface ResultLike<T> {
  isOk(): boolean
  unwrap(): T
  unwrapErr(): { message: string }
}

/** Subconjunto del cliente generado que usan los paneles. */
export interface PanelClient {
  owner_work_count(args: { owner: string }): Promise<Sim<number>>
  works_of_owner(args: { owner: string; start: number; limit: number }): Promise<Sim<bigint[]>>
  get_work(args: { work_id: bigint }): Promise<Sim<ResultLike<Work>>>
  get_terms(args: { work_id: bigint; version: number }): Promise<Sim<ResultLike<TermsVersion>>>
  work_license_count(args: { work_id: bigint }): Promise<Sim<number>>
  licenses_of_work(args: { work_id: bigint; start: number; limit: number }): Promise<Sim<bigint[]>>
  buyer_license_count(args: { buyer: string }): Promise<Sim<number>>
  licenses_of_buyer(args: { buyer: string; start: number; limit: number }): Promise<Sim<bigint[]>>
  get_license(args: { license_id: bigint }): Promise<Sim<ResultLike<License>>>
}

export interface IdList {
  ids: bigint[]
  total: number
  /** true si hay mas ids on-chain que los cargados (tope MAX_ITEMS). */
  partial: boolean
}

/** Pagina por posicion: start += items.length, hasta el total o hasta una pagina vacia. Nunca asume recibir `limit`. */
export async function fetchIds(count: number, page: (start: number, limit: number) => Promise<bigint[]>): Promise<IdList> {
  const ids: bigint[] = []
  let start = 0
  while (start < count && ids.length < MAX_ITEMS) {
    const items = await page(start, Math.min(MAX_PAGE, MAX_ITEMS - ids.length))
    if (items.length === 0) break
    ids.push(...items)
    start += items.length
  }
  return { ids, total: count, partial: count > ids.length }
}

export type Loaded<T> = { ok: true; value: T } | { ok: false; code: number | null; name: string }

async function readResult<T>(p: Promise<Sim<ResultLike<T>>>): Promise<Loaded<T>> {
  const sim = await p
  const r = sim.result
  if (r.isOk()) return { ok: true, value: r.unwrap() }
  return { ok: false, ...resolveContractError(r.unwrapErr().message, sim) }
}

export const loadWork = (c: PanelClient, workId: bigint) => readResult(c.get_work({ work_id: workId }))
export const loadTerms = (c: PanelClient, workId: bigint, version: number) => readResult(c.get_terms({ work_id: workId, version }))
export const loadLicense = (c: PanelClient, licenseId: bigint) => readResult(c.get_license({ license_id: licenseId }))

/** Ejecuta fn sobre cada item en tandas pequenas (no satura el RPC publico). */
async function mapBatched<I, O>(items: readonly I[], fn: (i: I) => Promise<O>, batch = 5): Promise<O[]> {
  const out: O[] = []
  for (let i = 0; i < items.length; i += batch) out.push(...(await Promise.all(items.slice(i, i + batch).map(fn))))
  return out
}

/** Ingresos verificables = suma de License.price_paid (bigint). Nunca number. */
export function sumRevenue(licenses: readonly Pick<License, 'price_paid'>[]): bigint {
  let total = 0n
  for (const l of licenses) total += l.price_paid
  return total
}

// ---------- Panel del comprador ----------

export interface BuyerEntry {
  license: License
  /** Obra de la licencia (null si no se pudo leer). */
  work: Work | null
  /** Version de terminos aceptada (null si no se pudo leer). */
  terms: TermsVersion | null
}
export interface BuyerPanel {
  buyer: string
  count: number
  partial: boolean
  entries: BuyerEntry[]
  /** Licencias cuyo get_license fallo (id, nombre del error). */
  unreadable: { id: bigint; name: string }[]
}

export async function loadBuyerPanel(c: PanelClient, buyer: string): Promise<BuyerPanel> {
  const count = (await c.buyer_license_count({ buyer })).result
  const list = await fetchIds(count, async (start, limit) => (await c.licenses_of_buyer({ buyer, start, limit })).result)
  const unreadable: BuyerPanel['unreadable'] = []
  const entries: BuyerEntry[] = []
  const loaded = await mapBatched(list.ids, async (id) => ({ id, r: await loadLicense(c, id) }))
  const licenses: License[] = []
  for (const { id, r } of loaded) {
    if (r.ok) licenses.push(r.value)
    else unreadable.push({ id, name: r.name })
  }
  const details = await mapBatched(licenses, async (license) => {
    const [w, tv] = await Promise.all([loadWork(c, license.work_id), loadTerms(c, license.work_id, license.terms_version)])
    return { license, work: w.ok ? w.value : null, terms: tv.ok ? tv.value : null } satisfies BuyerEntry
  })
  entries.push(...details)
  return { buyer, count, partial: list.partial, entries, unreadable }
}

// ---------- Panel del creador ----------

export interface CreatorVersion {
  version: number
  terms: TermsVersion | null
}
export interface CreatorWork {
  work: Work
  versions: CreatorVersion[]
  licenseCount: number
  licenses: License[]
  /** true si hay mas licencias on-chain que las cargadas: la suma es un minimo, no el total. */
  licensesPartial: boolean
  revenue: bigint
}
export interface CreatorPanel {
  owner: string
  workCount: number
  worksPartial: boolean
  works: CreatorWork[]
  unreadableWorks: { id: bigint; name: string }[]
  revenue: bigint
  licenseCount: number
  /** true si algun dato quedo incompleto (tope de lista o lectura fallida): los ingresos son un minimo. */
  partial: boolean
}

export async function loadCreatorWork(c: PanelClient, work: Work): Promise<CreatorWork> {
  const licenseCount = (await c.work_license_count({ work_id: work.id })).result
  const list = await fetchIds(licenseCount, async (start, limit) => (await c.licenses_of_work({ work_id: work.id, start, limit })).result)
  const loaded = await mapBatched(list.ids, (id) => loadLicense(c, id))
  const licenses = loaded.flatMap((r) => (r.ok ? [r.value] : []))
  const versionNums = Array.from({ length: work.current_version }, (_, i) => i + 1)
  const versions = await mapBatched(versionNums, async (version) => {
    const r = await loadTerms(c, work.id, version)
    return { version, terms: r.ok ? r.value : null } satisfies CreatorVersion
  })
  return {
    work,
    versions,
    licenseCount,
    licenses,
    licensesPartial: list.partial || licenses.length < list.ids.length,
    revenue: sumRevenue(licenses),
  }
}

export async function loadCreatorPanel(c: PanelClient, owner: string): Promise<CreatorPanel> {
  const workCount = (await c.owner_work_count({ owner })).result
  const list = await fetchIds(workCount, async (start, limit) => (await c.works_of_owner({ owner, start, limit })).result)
  const unreadableWorks: CreatorPanel['unreadableWorks'] = []
  const loaded = await mapBatched(list.ids, async (id) => ({ id, r: await loadWork(c, id) }))
  const works: CreatorWork[] = []
  const readable: Work[] = []
  for (const { id, r } of loaded) {
    if (r.ok) readable.push(r.value)
    else unreadableWorks.push({ id, name: r.name })
  }
  works.push(...(await mapBatched(readable, (w) => loadCreatorWork(c, w), 2)))
  return {
    owner,
    workCount,
    worksPartial: list.partial,
    works,
    unreadableWorks,
    revenue: works.reduce((a, w) => a + w.revenue, 0n),
    licenseCount: works.reduce((a, w) => a + w.licenseCount, 0),
    partial: list.partial || unreadableWorks.length > 0 || works.some((w) => w.licensesPartial),
  }
}

// ---------- Verificacion publica de una licencia ----------

export type LicenseView =
  | { status: 'ok'; license: License; work: Work | null; terms: TermsVersion | null }
  | { status: 'contract-error'; code: number | null; name: string }

export async function loadLicenseView(c: PanelClient, licenseId: bigint): Promise<LicenseView> {
  const r = await loadLicense(c, licenseId)
  if (!r.ok) return { status: 'contract-error', code: r.code, name: r.name }
  const license = r.value
  const [w, tv] = await Promise.all([loadWork(c, license.work_id), loadTerms(c, license.work_id, license.terms_version)])
  return { status: 'ok', license, work: w.ok ? w.value : null, terms: tv.ok ? tv.value : null }
}
