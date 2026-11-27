// Recuperacion del codigo de error de lecturas cuando la simulacion FALLA (Err de contrato => sin retval).
// Eventos REALES de testnet (get_license(999999)); el wrapper de simulacion es un objeto minimo con la misma forma.
import { describe, expect, it } from 'vitest'
import { DEPLOYED_CONTRACT_ID, DEPLOYED_SAC_ID } from '../config/deployed'
import { decodeDiagnosticEvents } from '../purchase/classifyError'
import { GET_LICENSE_999999_ERROR, GET_LICENSE_999999_EVENTS_B64 } from './__fixtures__/get-license-999999'
import { errorCodeFromSim, resolveContractError } from './registry'

const ids = { contractId: DEPLOYED_CONTRACT_ID, sacId: DEPLOYED_SAC_ID }
const failedSim = (events = decodeDiagnosticEvents(GET_LICENSE_999999_EVENTS_B64)) => ({
  simulation: { id: '1', latestLedger: 1, events, _parsed: true, error: GET_LICENSE_999999_ERROR },
})

describe('errorCodeFromSim con simulacion fallida real', () => {
  it('get_license(999999): recupera #2 (emisor HumanMade)', () => {
    expect(errorCodeFromSim(failedSim(), ids)).toBe(2)
    expect(resolveContractError('', failedSim(), ids)).toEqual({ code: 2, name: 'LicenseNotFound' })
  })
  it('emisor distinto de HumanMade => null (generico)', () => {
    expect(errorCodeFromSim(failedSim(), { ...ids, contractId: 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' })).toBeNull()
  })
  it('sin eventos o sin ids => null', () => {
    expect(errorCodeFromSim(failedSim([]), ids)).toBeNull()
    expect(errorCodeFromSim(failedSim(), null)).toBeNull()
  })
  it('sin simulacion fallida ni retval => null', () => {
    expect(errorCodeFromSim({}, ids)).toBeNull()
  })
})
