// DEF-RT-1: cada vista debe tener exactamente un <h1> en todos sus estados. DEF-ERR-1: u64 valido inexistente => #1.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { t } from '../i18n'
import { BuyerPanelView } from '../panels/BuyerPanel'
import { CreatorPanelView } from '../panels/CreatorPanel'
import { NeedsWallet } from '../panels/NeedsWallet'
import { WorkDetailView } from './WorkDetailPage'
import { NotFoundPage, Placeholder } from './StaticPages'
import { MarketplaceView } from './MarketplacePage'

const h1s = (html: string) => (html.match(/<h1[\s>]/g) ?? []).length
const noop = () => {}
const CID = 'CC75RHI4RO2QRIKXBHWB4ORQGV4V44HR75QEN5UHB5T6ENNE56GVPTBV'

describe('exactamente un h1 por vista', () => {
  it('paneles sin wallet / red incorrecta', () => {
    for (const title of ['buyer.title', 'creator.title'] as const)
      for (const wrongNetwork of [false, true]) expect(h1s(renderToStaticMarkup(<NeedsWallet wrongNetwork={wrongNetwork} title={title} />))).toBe(1)
  })
  it('paneles en loading y error', () => {
    for (const status of ['loading', 'error'] as const) {
      expect(h1s(renderToStaticMarkup(<CreatorPanelView state={{ status }} onRetry={noop} />))).toBe(1)
      expect(h1s(renderToStaticMarkup(<BuyerPanelView state={{ status }} onRetry={noop} />))).toBe(1)
    }
  })
  it('detalle de obra: loading, contract-error y error', () => {
    const v = { workId: 1n, verify: { status: 'running' } as const, contractId: CID, onRetry: noop }
    expect(h1s(renderToStaticMarkup(<WorkDetailView {...v} load={{ status: 'loading' }} />))).toBe(1)
    expect(h1s(renderToStaticMarkup(<WorkDetailView {...v} load={{ status: 'contract-error', code: 1, name: 'WorkNotFound' }} />))).toBe(1)
    expect(h1s(renderToStaticMarkup(<WorkDetailView {...v} load={{ status: 'error' }} />))).toBe(1)
  })
  it('marketplace, 404, placeholder y config invalida', () => {
    expect(h1s(renderToStaticMarkup(<MarketplaceView state={{ status: 'loading' }} onRetry={noop} onLoadMore={noop} />))).toBe(1)
    expect(h1s(renderToStaticMarkup(<NotFoundPage />))).toBe(1)
    expect(h1s(renderToStaticMarkup(<Placeholder title="pub.title" body="route.notFoundBody" />))).toBe(1)
  })
})

describe('DEF-ERR-1: u64 maximo inexistente', () => {
  it('muestra el mensaje de #1 WorkNotFound, no el generico', () => {
    const html = renderToStaticMarkup(
      <WorkDetailView workId={18446744073709551615n} verify={{ status: 'running' }} contractId={CID} onRetry={noop} load={{ status: 'contract-error', code: 1, name: 'WorkNotFound' }} />,
    )
    expect(html).toContain(t('contract.err.1'))
    expect(html).not.toContain(t('contract.err.generic'))
    expect(t('contract.err.1')).toBe('No se encontró la obra.')
  })
})
