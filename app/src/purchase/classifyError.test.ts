import { describe, expect, it } from 'vitest'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from '../config/deployed'
import { t } from '../i18n'
import { classifyContractError, decodeDiagnosticEvents, errorMessageKey } from './classifyError'
import { HM_VERSION_MISMATCH_EVENTS_B64, SAC_INSUFFICIENT_EVENTS_B64 } from './__fixtures__/g3-events'

const classify = (b64: string[]) => classifyContractError(decodeDiagnosticEvents(b64), DEPLOYED_SAC_ID, DEPLOYED_CONTRACT_ID)

/** Cambia el codigo de contrato (#10) de un evento XDR real por otro: secuencia SCV_ERROR(2), SCE_CONTRACT(0), code. */
function withCode(b64: string, n: number): string {
  const b = Buffer.from(b64, 'base64')
  for (let i = 0; i + 12 <= b.length; i++) {
    if (b.readUInt32BE(i) === 2 && b.readUInt32BE(i + 4) === 0 && b.readUInt32BE(i + 8) === 10) b.writeUInt32BE(n, i + 8)
  }
  return b.toString('base64')
}
/** Las fixtures HM reales: el evento de error del contrato es el indice 1 (el 0 es fn_call). */
const hmWithCode = (n: number) => [HM_VERSION_MISMATCH_EVENTS_B64[0], withCode(HM_VERSION_MISMATCH_EVENTS_B64[1], n)]

describe('classifyContractError con fixtures reales de testnet (docs/qa/evidence/G3)', () => {
  it('SAC: balance insuficiente (#10 emitido por el SAC) => insufficient_funds, NO VersionMismatch', () => {
    const cls = classify(SAC_INSUFFICIENT_EVENTS_B64)
    expect(cls).toEqual({ kind: 'insufficient_funds' })
    expect(t(errorMessageKey(cls))).toContain('Fondos insuficientes')
    expect(t(errorMessageKey(cls))).not.toContain('versión')
  })
  it('HM: #10 emitido por HumanMade => humanmade 10 (VersionMismatch)', () => {
    const cls = classify(HM_VERSION_MISMATCH_EVENTS_B64)
    expect(cls).toEqual({ kind: 'humanmade', code: 10 })
    expect(t(errorMessageKey(cls))).toContain('versión nueva')
  })
  it('el ultimo evento error de la fixture SAC apunta a HumanMade: usarlo daria VersionMismatch (trampa)', () => {
    const evs = decodeDiagnosticEvents(SAC_INSUFFICIENT_EVENTS_B64)
    const last = [...evs].reverse().find((e) => e.event.body.v0.topics[0]?.type === 'scvSymbol' && e.event.contractId)
    expect(last).toBeDefined()
    // El primer error se decide por el SAC aunque el ultimo error sea del contrato HM.
    expect(classifyContractError(evs, DEPLOYED_SAC_ID, DEPLOYED_CONTRACT_ID).kind).toBe('insufficient_funds')
  })
})

describe('tabla 1..17 de HumanMade (emisor = contrato)', () => {
  it.each([11, 12, 13, 17])('#%i se mapea a su mensaje propio', (n) => {
    const cls = classify(hmWithCode(n))
    expect(cls).toEqual({ kind: 'humanmade', code: n })
    expect(t(errorMessageKey(cls))).toBe(t(`contract.err.${n}` as 'contract.err.11'))
  })
  it('cada codigo 1..17 tiene mensaje y 18 es desconocido', () => {
    for (let n = 1; n <= 17; n++) expect(classify(hmWithCode(n))).toEqual({ kind: 'humanmade', code: n })
    expect(classify(hmWithCode(18))).toEqual({ kind: 'unknown' })
    expect(classify(hmWithCode(0 + 99))).toEqual({ kind: 'unknown' })
  })
  it('#11 PriceMismatch y #13 AlreadyLicensed son mensajes distintos del #10', () => {
    expect(t('contract.err.11')).not.toBe(t('contract.err.10'))
    expect(t('contract.err.13')).toContain('Ya tienes')
  })
})

describe('casos indistinguibles => generico seguro, nunca VersionMismatch', () => {
  it('sin eventos / undefined / null', () => {
    for (const evs of [[], undefined, null]) {
      expect(classifyContractError(evs, DEPLOYED_SAC_ID, DEPLOYED_CONTRACT_ID)).toEqual({ kind: 'unknown' })
    }
    expect(t(errorMessageKey({ kind: 'unknown' }))).toBe(t('buy.fail.generic'))
  })
  it('solo fn_call (sin evento error)', () => {
    expect(classify([HM_VERSION_MISMATCH_EVENTS_B64[0]])).toEqual({ kind: 'unknown' })
  })
  it('emisor desconocido: ni SAC ni contrato', () => {
    expect(classifyContractError(decodeDiagnosticEvents(HM_VERSION_MISMATCH_EVENTS_B64), DEPLOYED_SAC_ID, 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')).toEqual({
      kind: 'unknown',
    })
  })
  it('evento ilegible no lanza', () => {
    const bogus = { event: { type: { name: 'diagnostic' } } } as never
    expect(classifyContractError([bogus], DEPLOYED_SAC_ID, DEPLOYED_CONTRACT_ID)).toEqual({ kind: 'unknown' })
  })
})
