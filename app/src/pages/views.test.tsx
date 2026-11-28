// Render basico (SSR estatico, sin DOM) de las vistas con datos MOCK. Los efectos no corren aqui: la logica de
// datos se prueba en data/registry.test.ts y terms/terms.test.ts. Todos los datos de estas pruebas son mocks.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ConfigErrorView } from '../config/ConfigGate'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { ExplorerLink } from '../components/ExplorerLink'
import { ListingCard } from '../components/ListingCard'
import { t } from '../i18n'
import { mockListing } from '../test/fixtures'
import { HomePage } from './HomePage'
import { MarketplaceView, type MarketState } from './MarketplacePage'
import { NotFoundPage } from './StaticPages'
import { WorkDetailView, type VerifyState } from './WorkDetailPage'

const noop = () => {}
const okState = (ids: bigint[]): MarketState => ({
  status: 'ok',
  items: ids.map((id) => mockListing({ id })),
  done: true,
  loadingMore: false,
  moreError: false,
})
const render = (el: React.ReactElement) => renderToStaticMarkup(el)

describe('MarketplaceView', () => {
  it('carga: skeleton con texto accesible', () => {
    const h = render(<MarketplaceView state={{ status: 'loading' }} onRetry={noop} onLoadMore={noop} />)
    expect(h).toContain(t('market.loading'))
    expect(h).toContain('role="status"')
  })
  it('error: alerta con reintento', () => {
    const h = render(<MarketplaceView state={{ status: 'error' }} onRetry={noop} onLoadMore={noop} />)
    expect(h).toContain('role="alert"')
    expect(h).toContain(t('market.error.title'))
    expect(h).toContain(t('market.retry'))
  })
  it('vacio', () => {
    const h = render(<MarketplaceView state={okState([])} onRetry={noop} onLoadMore={noop} />)
    expect(h).toContain(t('market.empty.title'))
  })
  it('obra 2 destacada como demo; obra 1 en seccion QA con etiqueta; precio en XLM sin floats', () => {
    const h = render(<MarketplaceView state={okState([1n, 2n])} onRetry={noop} onLoadMore={noop} />)
    expect(h.indexOf(t('market.available.title'))).toBeGreaterThan(-1)
    expect(h.indexOf(t('market.available.title'))).toBeLessThan(h.indexOf(t('market.qa.title')))
    expect(h).toContain('<details')
    expect(h).toContain('data-testid="technical-records"')
    expect(h).not.toMatch(/<details[^>]* open/)
    expect(h).toContain('Metadato de demostración')
    expect(h).toContain('10 XLM')
    expect(h).toContain('href="/obra/2"')
    expect(h).toContain('href="/obra/1"')
    expect(h).toContain(t('market.end'))
  })
  it('con mas paginas muestra "Cargar mas"', () => {
    const s = { ...okState([2n]), done: false } as MarketState
    expect(render(<MarketplaceView state={s} onRetry={noop} onLoadMore={noop} />)).toContain(t('market.loadMore'))
  })
})

describe('ListingCard: texto del creador como texto plano (SEC-05)', () => {
  it('escapa HTML en titulo y descripcion', () => {
    const h = render(
      <ListingCard
        variant="normal"
        listing={mockListing({ id: 9n, title: '<img src=x onerror=alert(1)>', description: '<script>alert(1)</script>' })}
      />,
    )
    expect(h).not.toContain('<img src=x')
    expect(h).not.toContain('<script>')
    expect(h).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })
  it('obras sin fixture no muestran metadato de demostracion', () => {
    const h = render(<ListingCard variant="normal" listing={mockListing({ id: 9n })} />)
    expect(h).not.toContain('Metadato de demostración')
  })
})

const verified: VerifyState = {
  status: 'verified',
  template: { sha256: 'cf30a3ff9c2405f8234e7cc36571dd2ed4eec5eb98c6b4268f8a467289e3cc92', file: 'x.md', use: 'demo' },
  templateText: 'CONDICIONES <b>no html</b>',
  termsHash: '1cc7',
}
const detail = (load: Parameters<typeof WorkDetailView>[0]['load'], verify: VerifyState, workId = 2n) =>
  render(<WorkDetailView workId={workId} load={load} verify={verify} contractId={DEPLOYED_CONTRACT_ID} onRetry={noop} />)

describe('WorkDetailView', () => {
  it('carga', () => {
    expect(detail({ status: 'loading' }, { status: 'running' })).toContain(t('work.loading'))
  })
  it('obra inexistente (WorkNotFound) muestra mensaje del contrato', () => {
    const h = detail({ status: 'contract-error', code: 1, name: 'WorkNotFound' }, { status: 'running' }, 99n)
    expect(h).toContain(t('work.notFound.title'))
    expect(h).toContain(t('contract.err.1'))
  })
  it('error de red con reintento', () => {
    const h = detail({ status: 'error' }, { status: 'running' })
    expect(h).toContain(t('work.error.title'))
    expect(h).toContain('role="alert"')
  })
  it('verificada: aviso de autoria, hashes, precio, enlace de contrato y condiciones en <pre> sin HTML', () => {
    const h = detail({ status: 'ok', listing: mockListing() }, verified)
    expect(h).toContain('Autoría declarada por el titular; no verificada ni certificada')
    expect(h).toContain(t('work.verify.ok'))
    expect(h).toContain('<pre')
    expect(h).toContain('CONDICIONES &lt;b&gt;no html&lt;/b&gt;')
    expect(h).toContain('10 XLM')
    expect(h).toContain(`https://stellar.expert/explorer/testnet/contract/${DEPLOYED_CONTRACT_ID}`)
    expect(h).toContain('rel="noopener noreferrer"')
    expect(h).toContain('target="_blank"')
    expect(h).toContain('1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791')
    expect(h).toContain('d9b819e991839d02e3899e6b3e0d9e8a2d90c91f2b259cc5d0e0b103f9a47e2c')
    expect(h).toContain(t('work.acquire'))
    expect(h).toContain('aria-disabled="true"')
  })
  it('no coincide: alerta y sin texto de condiciones', () => {
    const h = detail({ status: 'ok', listing: mockListing() }, { status: 'mismatch' })
    expect(h).toContain(t('work.verify.mismatch'))
    expect(h).not.toContain('<pre')
  })
  it('obra 1: etiqueta de registro de prueba (QA)', () => {
    const h = detail({ status: 'ok', listing: mockListing({ id: 1n }) }, { status: 'mismatch' }, 1n)
    expect(h).toContain('Registro de prueba (QA)')
    expect(h).toContain(t('work.qaWarning'))
  })
  it('terms_uri se muestra como texto, nunca como enlace', () => {
    const h = detail({ status: 'ok', listing: mockListing({ termsUri: 'https://evil.example/x' }) }, verified)
    expect(h).toContain(t('work.terms.uri'))
    expect(h).toContain('https://evil.example/x')
    expect(h).not.toContain('href="https://evil.example')
  })
  it('avisa si el consentimiento de la obra difiere del de la version', () => {
    const l = mockListing()
    l.work.consent_ai_training_allowed = true
    expect(detail({ status: 'ok', listing: l }, verified)).toContain(t('work.consent.mismatch'))
  })
})

describe('otros', () => {
  it('ExplorerLink sin formato valido: texto sin enlace', () => {
    const h = render(<ExplorerLink kind="tx" value="javascript:alert(1)" />)
    expect(h).not.toContain('<a')
    expect(h).not.toContain('href')
  })
  it('ConfigErrorView lista los motivos en espanol', () => {
    const h = render(<ConfigErrorView errors={['config.err.contract', 'config.err.rpc']} />)
    expect(h).toContain(t('config.invalid'))
    expect(h).toContain(t('config.err.contract'))
    expect(h).toContain('role="alert"')
  })
  it('landing: CTAs, tagline propuesta y sin metricas', () => {
    const h = render(<HomePage />)
    expect(h).toContain('Tu creatividad. Tus condiciones. Tu recompensa.')
    expect(h).toContain('href="/marketplace"')
    expect(h).toContain('href="/publicar"')
    expect(h).not.toMatch(/\d+\s*(usuarios|creadores|obras)\b/i)
  })
  it('no encontrado', () => {
    expect(render(<NotFoundPage />)).toContain(t('route.notFound'))
  })
})
