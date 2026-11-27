// Progreso minimo de la publicacion en localStorage, SOLO para reanudar (work_id + paso). No es fuente de verdad:
// al volver se consulta get_work. Los terminos completos nunca dependen de esto (se reconstruyen de plantilla + cadena).
import { defaultStore, type KeyValueStore } from '../purchase/pending'
import { parseU64Id } from '../lib/u64'

export interface PublishProgress {
  workId: string
  step: 2 | 3 | 4
}

export const progressKey = (owner: string) => `hm:publish:${owner}`
export { defaultStore }

export function saveProgress(store: KeyValueStore | null, owner: string, p: PublishProgress): void {
  try {
    store?.setItem(progressKey(owner), JSON.stringify(p))
  } catch {
    /* comodidad, no critico */
  }
}

export function loadProgress(store: KeyValueStore | null, owner: string): { workId: bigint; step: 2 | 3 | 4 } | null {
  try {
    const raw = store?.getItem(progressKey(owner))
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<PublishProgress>
    const id = typeof p.workId === 'string' ? parseU64Id(p.workId) : null
    if (id === null || (p.step !== 2 && p.step !== 3 && p.step !== 4)) return null
    return { workId: id, step: p.step }
  } catch {
    return null
  }
}

export function clearProgress(store: KeyValueStore | null, owner: string): void {
  try {
    store?.removeItem(progressKey(owner))
  } catch {
    /* noop */
  }
}
