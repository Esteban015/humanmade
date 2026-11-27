// Componente del flujo de compra (SSR estatico: los efectos no corren). Datos y wallet MOCK; el puerto real/e2e
// no se invoca en el primer render. La maquina de estados se prueba en flow.test.ts con puerto mock.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { t } from '../i18n'
import { mockListing } from '../test/fixtures'
import { MOCK_CONNECTED_ADDR, mockWallet } from '../test/walletCtx'
import { TEMPLATE_REGISTRY } from '../terms/registry'
import { WalletContext, type WalletCtx } from '../wallet/walletContext'
import { PurchasePanel, type PanelVerify } from './PurchasePanel'

const verified: PanelVerify = { status: 'verified', template: TEMPLATE_REGISTRY[0], templateText: '[MOCK] plantilla', termsHash: 'ab'.repeat(32) }

const render = (wallet: WalletCtx, verify: PanelVerify = verified, listing = mockListing()) =>
  renderToStaticMarkup(
    <WalletContext.Provider value={wallet}>
      <PurchasePanel workId={2n} listing={listing} verify={verify} />
    </WalletContext.Provider>,
  )

describe('PurchasePanel (componente)', () => {
  it('sin wallet: aceptacion y compra deshabilitadas, pide conectar', () => {
    const h = render(mockWallet({ status: 'disconnected', address: null }))
    expect(h).toContain('data-testid="terms-accept"')
    expect(h).toContain(t('buy.connectFirst'))
    expect(h).toMatch(/data-testid="buy-button"[^>]*disabled/)
    expect(h).toContain('data-testid="buy-status" data-state="idle"')
  })
  it('conectada y verificada: arranca consultando el estado real (re-entrada) y sin bloqueo', () => {
    const h = render(mockWallet())
    expect(h).not.toContain('data-testid="buy-blocked"')
    expect(h).toContain(t('buy.checking'))
    expect(h).toMatch(/data-testid="buy-button"[^>]*disabled/) // hasta aceptar y terminar la consulta
    expect(h).toContain(t('buy.step2'))
  })
  it('terminos sin verificar: bloqueo visible y casilla deshabilitada', () => {
    const h = render(mockWallet(), { status: 'mismatch' })
    expect(h).toContain('data-testid="buy-blocked"')
    expect(h).toContain(t('buy.blocked.mismatch'))
    expect(h).toMatch(/data-testid="terms-accept"[^>]*disabled/)
  })
  it('titular intentando comprar su propia obra: bloqueado', () => {
    const listing = mockListing()
    const h = render(mockWallet({ address: listing.work.owner }), verified, listing)
    expect(h).toContain(t('buy.blocked.owner'))
  })
  it('red incorrecta: aviso y sin compra', () => {
    const h = render(mockWallet({ wrongNetwork: true }))
    expect(h).toContain(t('wallet.wrongNetwork'))
    expect(h).toMatch(/data-testid="buy-button"[^>]*disabled/)
  })
  it('no se renderiza ningun recibo ni hash sin transaccion real', () => {
    const h = render(mockWallet())
    expect(h).not.toContain('data-testid="receipt"')
    expect(h).not.toContain('pending-banner')
    expect(MOCK_CONNECTED_ADDR).toBeTruthy()
  })
})
