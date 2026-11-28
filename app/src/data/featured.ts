// Obras destacadas de la landing (INC4A-UX-SPEC 3.5): datos REALES del contrato, solo activas y sin la obra 1
// (prueba tecnica). Orden: primero las que tienen vista previa valida, luego work.id descendente. Maximo 3.
import type { Listing } from '../contract'
import { previewForWork } from '../media/bundledAssets'
import { isQaWork } from './demoFixtures'

export const FEATURED_MAX = 3

export function pickFeatured(items: readonly Listing[], hasPreview: (l: Listing) => boolean = (l) => previewForWork(l.work) !== null): Listing[] {
  return items
    .filter((l) => l.work.active && !isQaWork(l.work.id))
    .map((l) => ({ l, p: hasPreview(l) }))
    .sort((a, b) => (a.p === b.p ? (a.l.work.id === b.l.work.id ? 0 : a.l.work.id > b.l.work.id ? -1 : 1) : a.p ? -1 : 1))
    .slice(0, FEATURED_MAX)
    .map((x) => x.l)
}
