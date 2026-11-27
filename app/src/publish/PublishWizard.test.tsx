// Componente del asistente de publicacion (SSR estatico). Wallet y puerto MOCK. El flujo por paso se prueba en
// publish.test.ts; aqui, el render inicial, la accesibilidad basica y los testids de QA (INC3-TEST-PLAN sec. 3.3).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { t } from '../i18n'
import { CFG } from '../test/fixtures'
import { mockWallet } from '../test/walletCtx'
import { WalletContext, type WalletCtx } from '../wallet/walletContext'
import type { PublishPort } from './port'
import { PublishWizard } from './PublishWizard'

const port: PublishPort = {
  getWork: vi.fn(async () => null),
  getListing: vi.fn(async () => null),
  findOwnWorkByHash: vi.fn(async () => null),
  simulate: vi.fn(async () => ({ ok: false as const, reason: 'rpc' as const })),
  send: vi.fn(async () => ({ status: 'PENDING' as const })),
  getTransaction: vi.fn(async () => ({ status: 'NOT_FOUND' as const })),
}

const render = (wallet: WalletCtx) =>
  renderToStaticMarkup(
    <WalletContext.Provider value={wallet}>
      <PublishWizard port={port} cfg={CFG} />
    </WalletContext.Provider>,
  )

describe('PublishWizard (componente)', () => {
  it('sin wallet: pide conectar y no muestra el formulario', () => {
    const h = render(mockWallet({ status: 'disconnected', address: null }))
    expect(h).toContain('data-testid="publish-needs-wallet"')
    expect(h).toContain(t('pub.needWallet'))
    expect(h).not.toContain('data-testid="register-form"')
  })
  it('red incorrecta: mensaje y sin formulario', () => {
    const h = render(mockWallet({ wrongNetwork: true }))
    expect(h).toContain(t('pub.wrongNetwork'))
    expect(h).not.toContain('data-testid="register-form"')
  })
  it('conectada: paso 1 con testids de QA, etiquetas asociadas y aviso de que el archivo no se sube', () => {
    const h = render(mockWallet())
    for (const id of ['publish-wizard', 'register-form', 'register-file', 'register-title', 'register-description', 'register-submit', 'publish-status']) {
      expect(h).toContain(`data-testid="${id}"`)
    }
    expect(h).toContain('for="reg-file"')
    expect(h).toContain('for="reg-title"')
    expect(h).toContain('for="reg-desc"')
    expect(h).toContain(t('pub.file.help'))
    expect(h).toContain('aria-current="step"')
    expect(h).toMatch(/data-testid="register-submit"[^>]*disabled/) // sin archivo no hay hash
    expect(h).not.toContain('data-testid="register-hash"')
    expect(h).toContain(t('pub.field.bytes', { n: 0, max: 100 }))
  })
  it('no muestra pasos 2-4 ni recibos antes de registrar, ni aviso e2e fuera de ese modo', () => {
    const h = render(mockWallet())
    for (const id of ['consent-rights', 'consent-ai', 'publish-price', 'publish-submit', 'publish-done', 'publish-e2e-notice', 'publish-error']) {
      expect(h).not.toContain(`data-testid="${id}"`)
    }
  })
})
