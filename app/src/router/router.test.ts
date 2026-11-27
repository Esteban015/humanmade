import { describe, expect, it } from 'vitest'
import { matchRoute, paths } from './routes'
import { t } from '../i18n'
import { es } from '../i18n/es'

describe('matchRoute', () => {
  it('rutas fijas', () => {
    expect(matchRoute('/')).toEqual({ name: 'home' })
    expect(matchRoute('/marketplace')).toEqual({ name: 'marketplace' })
    expect(matchRoute('/marketplace/')).toEqual({ name: 'marketplace' })
    expect(matchRoute('/publicar')).toEqual({ name: 'publish' })
    expect(matchRoute('/panel/creador')).toEqual({ name: 'creator' })
    expect(matchRoute('/panel/comprador')).toEqual({ name: 'buyer' })
  })
  it('rutas con id u64 como bigint', () => {
    expect(matchRoute('/obra/2')).toEqual({ name: 'work', workId: 2n })
    expect(matchRoute('/licencia/18446744073709551615')).toEqual({ name: 'license', licenseId: 18446744073709551615n })
    expect(paths.work(2n)).toBe('/obra/2')
  })
  it.each(['/obra/0', '/obra/007', '/obra/-1', '/obra/1.5', '/obra/abc', '/obra/18446744073709551616', '/obra/', '/obra', '/licencia/0x10', '/obra/1/x', '/otra', '/obra/%31'])(
    '%s => no encontrado (sin llamar al contrato)',
    (p) => {
      expect(matchRoute(p).name).toBe('notFound')
    },
  )
})

describe('i18n t()', () => {
  it('interpola parametros como texto', () => {
    expect(t('card.versionValue', { n: 3 })).toBe('v3')
    expect(t('route.license.body', { id: 5n })).toContain('5')
  })
  it('no interpola HTML: devuelve string y deja intactos parametros ausentes', () => {
    expect(t('card.openLabel', { title: '<b>x</b>' })).toContain('<b>x</b>') // texto; React lo escapa al renderizar
    expect(t('card.openLabel')).toContain('{title}')
  })
  it('todas las claves de error 1..17 existen', () => {
    for (let i = 1; i <= 17; i++) expect(`contract.err.${i}` in es).toBe(true)
  })
})
