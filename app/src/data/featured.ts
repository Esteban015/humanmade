// Obras destacadas de la landing (INC4A-UX-SPEC 3.5): datos REALES del contrato, solo activas y sin la obra 1
// (prueba tecnica). Orden: primero las que tienen vista previa valida, luego work.id descendente. Maximo 3.
import type { Listing } from '../contract'
import { previewForWork } from '../media/bundledAssets'
import { isDemoWork, isQaWork } from './demoFixtures'

export const FEATURED_MAX = 3

export function pickFeatured(items: readonly Listing[], hasPreview: (l: Listing) => boolean = (l) => previewForWork(l.work) !== null): Listing[] {
  return items
    .filter((l) => l.work.active && !isQaWork(l.work.id))
    .map((l) => ({ l, p: hasPreview(l) }))
    .sort((a, b) => (a.p === b.p ? (a.l.work.id === b.l.work.id ? 0 : a.l.work.id > b.l.work.id ? -1 : 1) : a.p ? -1 : 1))
    .slice(0, FEATURED_MAX)
    .map((x) => x.l)
}

/**
 * Orden estable del catalogo comercial (Inc 4B): primero las obras con vista previa valida (obra 3), luego las obras de
 * demostracion (obra 2) y despues el resto por work.id descendente. No agrega ni elimina obras.
 */
export function sortCatalog(items: readonly Listing[], hasPrev: (l: Listing) => boolean = (l) => previewForWork(l.work) !== null): Listing[] {
  const rank = (l: Listing) => (hasPrev(l) ? 0 : isDemoWork(l.work.id) ? 1 : 2)
  return [...items].sort((a, b) => rank(a) - rank(b) || (a.work.id === b.work.id ? 0 : a.work.id > b.work.id ? -1 : 1))
}
