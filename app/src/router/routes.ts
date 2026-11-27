// Tabla de rutas pura (sin React). Solo mira el pathname: query y hash NUNCA influyen (guia INC3 sec. 11).
import { parseU64Id } from '../lib/u64'

export type Route =
  | { name: 'home' }
  | { name: 'marketplace' }
  | { name: 'work'; workId: bigint }
  | { name: 'publish' }
  | { name: 'creator' }
  | { name: 'buyer' }
  | { name: 'license'; licenseId: bigint }
  | { name: 'notFound' }

export const paths = {
  home: '/',
  marketplace: '/marketplace',
  work: (id: bigint) => `/obra/${id.toString()}`,
  publish: '/publicar',
  creator: '/panel/creador',
  buyer: '/panel/comprador',
  license: (id: bigint) => `/licencia/${id.toString()}`,
} as const

export function matchRoute(pathname: string): Route {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const seg = p.split('/').slice(1)
  if (p === '/') return { name: 'home' }
  if (p === '/marketplace') return { name: 'marketplace' }
  if (p === '/publicar') return { name: 'publish' }
  if (p === '/panel/creador') return { name: 'creator' }
  if (p === '/panel/comprador') return { name: 'buyer' }
  if (seg.length === 2 && seg[0] === 'obra') {
    const id = parseU64Id(seg[1])
    return id === null ? { name: 'notFound' } : { name: 'work', workId: id }
  }
  if (seg.length === 2 && seg[0] === 'licencia') {
    const id = parseU64Id(seg[1])
    return id === null ? { name: 'notFound' } : { name: 'license', licenseId: id }
  }
  return { name: 'notFound' }
}
