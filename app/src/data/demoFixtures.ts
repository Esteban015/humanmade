// FIXTURES DE DEMOSTRACION (no estan on-chain). Se vinculan a work_ids REALES; nunca crean obras inexistentes.
// El metadato visual se rotula siempre como "Metadato de demostracion" en la UI.
import type { Listing } from '../contract'

/** Obra 2: obra de demostracion limpia (docs/deployment/CONTRACTS.md). */
export const DEMO_WORK_IDS: readonly bigint[] = [2n]
/** Obra 1: evidencia de QA (alterada en el incidente QA-D-01). Nunca se muestra como publicacion principal. */
export const QA_WORK_IDS: readonly bigint[] = [1n]

export interface DemoMeta {
  category: string
}
const DEMO_META: Record<string, DemoMeta> = {
  '2': { category: 'Texto breve' },
}

export function demoMetaFor(workId: bigint): DemoMeta | null {
  return DEMO_META[workId.toString()] ?? null
}
export const isDemoWork = (id: bigint) => DEMO_WORK_IDS.includes(id)
export const isQaWork = (id: bigint) => QA_WORK_IDS.includes(id)

export interface GroupedListings {
  demo: Listing[]
  others: Listing[]
  qa: Listing[]
}

export function groupListings(listings: readonly Listing[]): GroupedListings {
  const g: GroupedListings = { demo: [], others: [], qa: [] }
  for (const l of listings) {
    if (isQaWork(l.work.id)) g.qa.push(l)
    else if (isDemoWork(l.work.id)) g.demo.push(l)
    else g.others.push(l)
  }
  return g
}
