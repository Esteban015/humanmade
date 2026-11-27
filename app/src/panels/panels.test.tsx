// Render SSR estatico de los paneles y de la verificacion publica con datos MOCK (los efectos no corren aqui).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { t } from '../i18n'
import { BUYER, CREATOR, mockLicense, mockListing } from '../test/fixtures'
import type { BuyerPanel as BuyerData, CreatorPanel as CreatorData } from '../data/panels'
import { VerifyForm } from '../components/VerifyForm'
import { BuyerPanelView } from './BuyerPanel'
import { CreatorPanelView } from './CreatorPanel'
import { LicenseEvidence } from './LicenseEvidence'
import { LicenseVerifyView } from './LicensePage'
import { NeedsWallet } from './NeedsWallet'

const noop = () => {}
const render = (el: React.ReactElement) => renderToStaticMarkup(el)
const H = 'c'.repeat(64)

const l2 = mockListing({ id: 2n })
const buyerData = (n: number): BuyerData => ({
  buyer: BUYER,
  count: n,
  partial: false,
  unreadable: [],
  entries: Array.from({ length: n }, (_, i) => ({ license: mockLicense({ id: BigInt(i + 1) }), work: l2.work, terms: l2.terms })),
})

describe('BuyerPanelView (MOCK)', () => {
  it('carga, error y vacio', () => {
    expect(render(<BuyerPanelView state={{ status: 'loading' }} onRetry={noop} />)).toContain(t('panel.loading'))
    const err = render(<BuyerPanelView state={{ status: 'error' }} onRetry={noop} />)
    expect(err).toContain('role="alert"')
    expect(err).toContain('data-testid="panel-error"')
    const empty = render(<BuyerPanelView state={{ status: 'ok', data: buyerData(0) }} onRetry={noop} />)
    expect(empty).toContain(t('buyer.empty.title'))
    expect(empty).toContain('data-testid="my-licenses"')
  })
  it('fila de licencia: obra, version, terms_hash, precio pagado, titular, fecha, ledger y enlace a verificacion', () => {
    const h = render(<BuyerPanelView state={{ status: 'ok', data: buyerData(1) }} onRetry={noop} />)
    expect(h).toContain('data-testid="license-row"')
    expect(h).toContain('data-license-id="1"')
    expect(h).toContain(l2.work.title)
    expect(h).toContain('1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791')
    expect(h).toContain('10 XLM')
    expect(h).toContain('5950795')
    expect(h).toContain('href="/licencia/1"')
    expect(h).toContain('href="/obra/2"')
    expect(h).toContain('stellar.expert/explorer/testnet/account/')
  })
})

describe('CreatorPanelView (MOCK)', () => {
  const lic = mockLicense({ id: 1n })
  const data: CreatorData = {
    owner: CREATOR,
    workCount: 1,
    worksPartial: false,
    unreadableWorks: [],
    revenue: 300000000n,
    licenseCount: 1,
    partial: false,
    works: [{ work: l2.work, versions: [{ version: 1, terms: l2.terms }], licenseCount: 1, licenses: [lic], licensesPartial: false, revenue: 300000000n }],
  }
  it('ingresos en XLM desde bigint, aclaracion y filas de obra', () => {
    const h = render(<CreatorPanelView state={{ status: 'ok', data }} onRetry={noop} />)
    expect(h).toContain('data-testid="creator-panel"')
    expect(h).toContain('data-testid="creator-revenue"')
    expect(h).toContain('data-stroops="300000000"')
    expect(h).toContain('30 XLM')
    expect(h).toContain(t('creator.revenue.note'))
    expect(h).toContain('data-testid="creator-work-row"')
    expect(h).toContain('href="/licencia/1"')
    expect(h).toContain('href="/obra/2"')
  })
  it('vacio, carga y error', () => {
    const empty = render(<CreatorPanelView state={{ status: 'ok', data: { ...data, works: [], workCount: 0, revenue: 0n, licenseCount: 0 } }} onRetry={noop} />)
    expect(empty).toContain(t('creator.empty.title'))
    expect(render(<CreatorPanelView state={{ status: 'loading' }} onRetry={noop} />)).toContain(t('panel.loading'))
    expect(render(<CreatorPanelView state={{ status: 'error' }} onRetry={noop} />)).toContain('data-testid="panel-error"')
  })
  it('total parcial se avisa como minimo', () => {
    const h = render(<CreatorPanelView state={{ status: 'ok', data: { ...data, partial: true } }} onRetry={noop} />)
    expect(h).toContain(t('creator.revenue.partial'))
  })
})

describe('LicenseEvidence (MOCK)', () => {
  const license = mockLicense()
  it('hash verificado: enlace a la tx', () => {
    const h = render(<LicenseEvidence license={license} lookup={{ status: 'ok', data: { status: 'verified', hash: H, source: 'event' } }} />)
    expect(h).toContain(`explorer/testnet/tx/${H}`)
    expect(h).toContain('data-state="verified"')
  })
  it('hash mock se rotula', () => {
    const h = render(<LicenseEvidence license={license} lookup={{ status: 'ok', data: { status: 'verified', hash: H, source: 'event', mock: true } }} />)
    expect(h).toContain(t('lic.hash.mock'))
  })
  it('fuera de retencion: sin hash, con ledger y enlaces de cuenta y contrato', () => {
    const h = render(<LicenseEvidence license={license} lookup={{ status: 'ok', data: { status: 'unavailable', reason: 'out-of-retention' } }} />)
    expect(h).toContain('Hash no disponible en la retención del RPC')
    expect(h).not.toContain('explorer/testnet/tx/')
    expect(h).toContain('5950795')
    expect(h).toContain('explorer/testnet/account/')
    expect(h).toContain('explorer/testnet/contract/')
  })
  it('cargando y error: nunca un hash', () => {
    expect(render(<LicenseEvidence license={license} lookup={{ status: 'loading' }} />)).not.toContain('explorer/testnet/tx/')
    expect(render(<LicenseEvidence license={license} lookup={{ status: 'error', error: new Error('x') }} />)).toContain(t('lic.hash.error'))
  })
})

describe('LicenseVerifyView (MOCK)', () => {
  it('siempre muestra el aviso de autoria declarada', () => {
    for (const load of [{ status: 'loading' }, { status: 'error' }, { status: 'contract-error', code: 2, name: 'LicenseNotFound' }] as const) {
      const h = render(<LicenseVerifyView licenseId={1n} load={load} onRetry={noop} />)
      expect(h).toContain('Esta licencia acredita una compra registrada en Stellar Testnet. No es una certificación legal de autoría; la autoría es declarada por el titular.')
    }
  })
  it('no encontrada: estado claro con el mensaje del contrato #2', () => {
    const h = render(<LicenseVerifyView licenseId={99n} load={{ status: 'contract-error', code: 2, name: 'LicenseNotFound' }} onRetry={noop} />)
    expect(h).toContain('data-testid="license-not-found"')
    expect(h).toContain(t('license.notFound.title'))
    expect(h).toContain(t('contract.err.2'))
  })
  it('ok: comprador, titular, obra, version, terms_hash, precio, fecha y ledger', () => {
    const h = render(<LicenseVerifyView licenseId={1n} load={{ status: 'ok', license: mockLicense(), work: l2.work, terms: l2.terms }} onRetry={noop} />)
    expect(h).toContain('data-testid="license-detail"')
    expect(h).toContain(l2.work.title)
    expect(h).toContain('1cc70ae542e19ff8c77e71717e86a8f7fad3e4bddf4a13de6675a28766820791')
    expect(h).toContain('10 XLM')
    expect(h).toContain('5950795')
    expect(h).toContain('data-testid="license-terms-verification"')
  })
  it('texto del creador como texto plano (sin HTML)', () => {
    const w = { ...l2.work, title: '<img src=x onerror=alert(1)>' }
    const h = render(<LicenseVerifyView licenseId={1n} load={{ status: 'ok', license: mockLicense(), work: w, terms: l2.terms }} onRetry={noop} />)
    expect(h).not.toContain('<img src=x')
    expect(h).toContain('&lt;img src=x')
  })
})

describe('NeedsWallet y VerifyForm', () => {
  it('sin wallet: invita a conectar', () => {
    expect(render(<NeedsWallet wrongNetwork={false} />)).toContain(t('panel.needsWallet.title'))
    expect(render(<NeedsWallet wrongNetwork={true} />)).toContain('role="alert"')
  })
  it('formulario de verificacion con label asociado', () => {
    const h = render(<VerifyForm />)
    expect(h).toContain('data-testid="verify-form"')
    expect(h).toContain(t('verify.form.input'))
    expect(h).toContain('for=')
  })
})
