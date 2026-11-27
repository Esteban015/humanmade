// Persistencia de la compra pendiente en localStorage SOLO para recuperar el hash tras recargar (guia INC3 sec. 6,
// CONTRACT-INTERFACE sec. 10.4). No es fuente de verdad: la verdad es find_license / getTransaction. La
// disponibilidad de los terminos NO depende de esto.
export interface PendingPurchase {
  hash: string
  workId: string
  version: number
  buyer: string
  ts: number
  /** Limite de la tx (segundos Unix) para decidir expiracion. */
  maxTime?: number
}

export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const pendingKey = (buyer: string, workId: bigint | string, version: number) =>
  `hm:pending:${buyer}:${workId.toString()}:${version}`

export function defaultStore(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null // almacenamiento bloqueado: la app sigue funcionando sin recuperar el hash
  }
}

export function savePending(store: KeyValueStore | null, p: PendingPurchase): void {
  try {
    store?.setItem(pendingKey(p.buyer, p.workId, p.version), JSON.stringify(p))
  } catch {
    /* comodidad, no critico */
  }
}

export function loadPending(store: KeyValueStore | null, buyer: string, workId: bigint, version: number): PendingPurchase | null {
  try {
    const raw = store?.getItem(pendingKey(buyer, workId, version))
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<PendingPurchase>
    if (typeof p.hash !== 'string' || !/^[0-9a-f]{64}$/.test(p.hash)) return null
    if (p.buyer !== buyer || p.workId !== workId.toString() || p.version !== version) return null
    return p as PendingPurchase
  } catch {
    return null
  }
}

export function clearPending(store: KeyValueStore | null, buyer: string, workId: bigint, version: number): void {
  try {
    store?.removeItem(pendingKey(buyer, workId, version))
  } catch {
    /* noop */
  }
}

/**
 * Hash de una compra YA confirmada en este navegador (comodidad, no fuente de verdad). Se guarda por licencia al
 * confirmar el recibo y SOLO se muestra tras verificarlo con getTransaction (ledger == License.ledger).
 */
export interface ConfirmedPurchaseHash {
  hash: string
  licenseId: string
  buyer: string
}
export const confirmedKey = (licenseId: bigint | string) => `hm:confirmed:${licenseId.toString()}`

export function saveConfirmedHash(store: KeyValueStore | null, p: ConfirmedPurchaseHash): void {
  try {
    store?.setItem(confirmedKey(p.licenseId), JSON.stringify(p))
  } catch {
    /* comodidad, no critico */
  }
}

export function loadConfirmedHash(store: KeyValueStore | null, licenseId: bigint): ConfirmedPurchaseHash | null {
  try {
    const raw = store?.getItem(confirmedKey(licenseId))
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<ConfirmedPurchaseHash>
    if (typeof p.hash !== 'string' || !/^[0-9a-f]{64}$/.test(p.hash)) return null
    if (p.licenseId !== licenseId.toString() || typeof p.buyer !== 'string') return null
    return p as ConfirmedPurchaseHash
  } catch {
    return null
  }
}
