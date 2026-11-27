import type { PurchaseState } from './flow'

export type UiState = 'idle' | 'signing' | 'submitting' | 'pending' | 'success' | 'error' | 'cancelled'
export function uiStateOf(s: PurchaseState): UiState {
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
