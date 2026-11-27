import type { UiState } from '../purchase/uiState'
import type { StepState } from './flow'

/** Valor de data-state de `publish-status` (mismo vocabulario que `buy-status`). */
export function stepUiState(s: StepState): UiState {
  switch (s.s) {
    case 'simulating':
    case 'awaiting_signature':
      return 'signing'
    case 'submitting':
      return 'submitting'
    case 'pending':
    case 'unknown':
      return 'pending'
    case 'confirmed':
      return 'success'
    case 'failed':
      return 'error'
    case 'cancelled':
      return 'cancelled'
    default:
      return 'idle'
  }
}
