// Rutas reales de la app (app/src/router/routes.ts). Fuente de verdad: FE-01/FE-02.
export const ROUTES = {
  landing: '/',
  marketplace: '/marketplace',
  work: (id: string | number | bigint) => `/obra/${id}`,
  license: (id: string | number | bigint) => `/licencia/${id}`,
  publish: '/publicar',
  creatorPanel: '/panel/creador',
  buyerPanel: '/panel/comprador',
} as const
