// Seams de test SOLO en modo e2e (import.meta.env.MODE === 'e2e'). En produccion `E2E` es la constante `false`
// y el bundler elimina todo codigo detras de ella: el build no contiene los seams de test (se verifica con grep en dist/).
// Los seams nunca contienen claves; la firma "ok" devuelve el XDR SIN firmar (solo para la UI).
export const E2E: boolean = import.meta.env.MODE === 'e2e'

export interface HmTestWallet {
  installed: boolean
  address?: string
  /** (aditivo, W-07) firmante que devuelve la wallet mock en la firma; por defecto `address`. Permite probar signer_mismatch. */
  signerAddress?: string
  networkPassphrase?: string
  signBehavior: 'ok' | 'cancel' | 'error'
  onSign?: (xdr: string) => void
}

/**
 * Seam RPC (opcional, solo e2e). Todo es opcional; se relee en cada llamada.
 * En e2e NUNCA se envia nada a la red real: el puerto de compra es siempre el de prueba.
 *  - balance:        stroops como string (def. "10000000000" = 1000 XLM)
 *  - fee:            stroops como string de la comision (def. "2653836")
 *  - existingLicenseId: string|null, resultado de find_license (def. null; tras SUCCESS pasa a licenseId)
 *  - simulation:     "ok" | { error, events } | "no_account" | "rpc_error". `{error, events}` es el mismo formato que el
 *                    campo `result` de e2e/fixtures/sim-purchase-*.json: events = DiagnosticEvent XDR base64, que se
 *                    clasifican con classifyContractError (mismo mapper que en produccion).
 *  - hash:           hash hex de 64 chars de la tx simulada (def. 64 x "a")
 *  - send:           "PENDING" | "ERROR:<codigo>" (p.ej. "ERROR:txBAD_SEQ") | "TRY_AGAIN_LATER" | "DUPLICATE" | "THROW"
 *  - getTransaction: secuencia de "NOT_FOUND" | "SUCCESS" | "FAILED" | { status, events? }; la ultima se repite
 *                    (def. ["SUCCESS"]). Se consume tanto en el polling como en la re-entrada.
 *  - licenseId:      id de la licencia tras SUCCESS (def. "3")
 *  - latestLedgerCloseTime: segundos Unix (para expirar pendientes por maxTime)
 *  - publish:        extension de /publicar (HmTestPublish, mas abajo)
 *  - licenseHash:    (aditivo, FE-03) hash de tx de las licencias en /panel/* y /licencia/:id. Sin este campo los
 *                    paneles hacen lecturas REALES (passthrough) y getEvents real. Con el, el resultado es MOCK y la UI
 *                    lo rotula: { status?: "found"|"out_of_retention"|"error", hash?: 64 hex (def. 64 x "b") }
 */
export interface HmTestRpc {
  balance?: string
  fee?: string
  existingLicenseId?: string | null
  simulation?: 'ok' | 'no_account' | 'rpc_error' | { error: string; events: string[] }
  hash?: string
  send?: string
  getTransaction?: (string | { status: string; events?: string[] })[]
  licenseId?: string
  latestLedgerCloseTime?: number
  publish?: HmTestPublish
  licenseHash?: { status?: 'found' | 'out_of_retention' | 'error'; hash?: string }
}

/** Pasos de la publicacion (/publicar). */
export type HmPublishStep = 'register' | 'consent' | 'publish'
export type HmSim = 'ok' | 'no_account' | 'rpc_error' | { error: string; events: string[] }
export type HmTxSeq = (string | { status: string; events?: string[] })[]

/**
 * Extension para /publicar (todo opcional, aditivo: no cambia ningun campo anterior). Se relee en cada llamada.
 * Los campos por paso (`simulation`, `send`, `getTransaction`, `hash`) caen, si faltan, a los campos globales de
 * HmTestRpc (`simulation`, `send`, `getTransaction`, `hash`, `fee`), con las mismas formas.
 *  - workId:         id (string u64) que devuelve register_work tras SUCCESS (def. "7")
 *  - existingWorkId: string|null, resultado de buscar una obra propia con el mismo content_hash ANTES de registrar
 *                    (def. null). Sirve para el enlace de #3 DuplicateContent; tras registrar pasa a `workId`.
 *  - initialWork:    estado on-chain de la obra al reanudar: { id, consentDeclared, currentVersion } o null (def. null).
 *                    La obra mock pertenece a la cuenta conectada. Tras cada paso confirmado el estado avanza solo.
 *  - simulation / send / getTransaction / hash: por paso { register?, consent?, publish? }
 *  - consentAi:      bool, ai_training_allowed del consentimiento inicial de `initialWork` (def. false)
 */
export interface HmTestPublish {
  workId?: string
  existingWorkId?: string | null
  initialWork?: { id: string; consentDeclared: boolean; currentVersion: number } | null
  consentAi?: boolean
  simulation?: Partial<Record<HmPublishStep, HmSim>>
  send?: Partial<Record<HmPublishStep, string>>
  getTransaction?: Partial<Record<HmPublishStep, HmTxSeq>>
  hash?: Partial<Record<HmPublishStep, string>>
}

declare global {
  interface Window {
    __HM_TEST_WALLET__?: HmTestWallet
    __HM_TEST_RPC__?: HmTestRpc
  }
}

export function testWallet(): HmTestWallet | undefined {
  return E2E ? window.__HM_TEST_WALLET__ : undefined
}
export function testRpc(): HmTestRpc {
  return (E2E ? window.__HM_TEST_RPC__ : undefined) ?? {}
}
