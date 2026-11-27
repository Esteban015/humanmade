// Navegacion con History API (sin dependencias). Solo rutas internas.
import { useSyncExternalStore } from 'react'
import { matchRoute, type Route } from './routes'

export const NAV_EVENT = 'hm:navigate'

function subscribe(cb: () => void): () => void {
  window.addEventListener('popstate', cb)
  window.addEventListener(NAV_EVENT, cb)
  return () => {
    window.removeEventListener('popstate', cb)
    window.removeEventListener(NAV_EVENT, cb)
  }
}

const getPathname = () => window.location.pathname

export function useRoute(): Route {
  const pathname = useSyncExternalStore(subscribe, getPathname, () => '/')
  return matchRoute(pathname)
}

export function navigate(path: string): void {
  if (!path.startsWith('/') || path.startsWith('//')) return // solo rutas internas
  window.history.pushState(null, '', path)
  window.dispatchEvent(new Event(NAV_EVENT))
  window.scrollTo(0, 0)
  document.getElementById('main')?.focus()
}
