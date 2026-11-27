import { EmptyState } from '../components/EmptyState'
import { t, type TextKey } from '../i18n'

/** Los paneles requieren wallet conectada (solo lectura: no se firma nada). */
export function NeedsWallet({ wrongNetwork, title = 'panel.needsWallet.title' }: { wrongNetwork: boolean; title?: TextKey }) {
  return (
    <div className="container section" data-testid="panel-needs-wallet">
      <h1>{t(title)}</h1>
      {wrongNetwork ? (
        <p className="notice notice--warn" role="alert">
          {t('panel.wrongNetwork')}
        </p>
      ) : (
        <EmptyState title={t('panel.needsWallet.title')}>{t('panel.needsWallet.body')}</EmptyState>
      )}
    </div>
  )
}
