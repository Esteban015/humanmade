// Mapper unico de errores de contrato de `purchase` (CONTRACT-INTERFACE sec. 10.3, guia INC3 sec. 4.2).
// Decide por el contract_id EMISOR del PRIMER evento de diagnostico de tipo `error`, ANTES de mirar el codigo:
// el #10 del SAC (balance insuficiente) colisiona con VersionMismatch (#10) de HumanMade.
// NO usar unwrapErr()/parseError del cliente generado: mapean solo por numero.
import { StrKey, scValToNative, xdr } from '@stellar/stellar-sdk'
import type { TextKey } from '../i18n'

export type ContractErrorClass =
  | { kind: 'insufficient_funds' }
  | { kind: 'humanmade'; code: number }
  | { kind: 'unknown' }

export const HUMANMADE_ERROR_MIN = 1
export const HUMANMADE_ERROR_MAX = 17

interface ErrorEventInfo {
  contractId: string | null
  code: number | null
}

/** Primer evento diagnostico de tipo `error` (topic[0] = simbolo "error"), con su emisor y codigo de contrato. */
function firstErrorEvent(events: readonly xdr.DiagnosticEvent[]): ErrorEventInfo | null {
  for (const de of events) {
    try {
      const ev = de.event
      if (ev.type.name !== 'diagnostic') continue
      const topics = ev.body.v0.topics
      if (topics.length === 0) continue
      if (topics[0].type !== 'scvSymbol' || scValToNative(topics[0]) !== 'error') continue
      const contractId = ev.contractId ? StrKey.encodeContract(ev.contractId.value) : null
      let code: number | null = null
      const t1 = topics[1]
      if (t1 && t1.type === 'scvError' && t1.error.type === 'sceContract') code = t1.error.contractCode
      return { contractId, code }
    } catch {
      return null // evento ilegible: no se puede determinar el emisor
    }
  }
  return null
}

export function classifyContractError(
  events: readonly xdr.DiagnosticEvent[] | null | undefined,
  sacId: string,
  contractId: string,
): ContractErrorClass {
  if (!events || events.length === 0) return { kind: 'unknown' }
  const first = firstErrorEvent(events)
  if (!first || first.contractId === null) return { kind: 'unknown' }
  if (first.contractId === sacId) return { kind: 'insufficient_funds' }
  if (first.contractId === contractId) {
    if (first.code !== null && first.code >= HUMANMADE_ERROR_MIN && first.code <= HUMANMADE_ERROR_MAX) {
      return { kind: 'humanmade', code: first.code }
    }
  }
  return { kind: 'unknown' }
}

/** Decodifica eventos base64 XDR (fixtures o respuestas crudas). */
export function decodeDiagnosticEvents(b64: readonly string[]): xdr.DiagnosticEvent[] {
  return b64.map((e) => xdr.DiagnosticEvent.fromXDR(e, 'base64'))
}

export function errorMessageKey(cls: ContractErrorClass): TextKey {
  if (cls.kind === 'insufficient_funds') return 'buy.fail.insufficientSac'
  if (cls.kind === 'humanmade') return `contract.err.${cls.code}` as TextKey
  return 'buy.fail.generic'
}
