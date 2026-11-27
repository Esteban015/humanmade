import type { License } from '../contract'
import { ExplorerLink } from '../components/ExplorerLink'
import { Skeleton } from '../components/Skeleton'
import type { AsyncState } from '../hooks/useAsync'
import { t } from '../i18n'
import type { HashLookup } from '../data/txHash'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'

/**
 * Evidencia verificable de una licencia: ledger, hash de la tx SOLO si se pudo verificar, y enlaces a la cuenta del
 * comprador y al contrato. Nunca presenta un hash no verificado.
 */
export function LicenseEvidence({ license, lookup, contractId = DEPLOYED_CONTRACT_ID }: { license: License; lookup: AsyncState<HashLookup>; contractId?: string }) {
  const state = lookup.status === 'loading' ? 'checking' : lookup.status === 'error' ? 'error' : lookup.data.status === 'verified' ? 'verified' : lookup.data.reason
  return (
    <div className="evidence" data-testid="license-evidence" aria-label={t('lic.evidence')}>
      <h4>{t('lic.evidence')}</h4>
      <dl className="facts facts--stack">
        <div>
          <dt>{t('lic.ledger')}</dt>
          <dd className="mono" data-testid="license-ledger">
            {license.ledger}
          </dd>
        </div>
        <div>
          <dt>{t('lic.hash.label')}</dt>
          <dd className="wrap" data-testid="license-hash" data-state={state} aria-live="polite">
            {lookup.status === 'loading' ? <Skeleton lines={1} label={t('lic.hash.checking')} /> : null}
            {lookup.status === 'error' ? <span>{t('lic.hash.error')}</span> : null}
            {lookup.status === 'ok' && lookup.data.status === 'verified' ? (
              <>
                <ExplorerLink kind="tx" value={lookup.data.hash} />
                <span className="muted small block">
                  {lookup.data.mock ? t('lic.hash.mock') : lookup.data.source === 'local' ? t('lic.hash.local') : t('lic.hash.event')}
                </span>
              </>
            ) : null}
            {lookup.status === 'ok' && lookup.data.status === 'unavailable' ? (
              <>
                <strong>
                  {lookup.data.reason === 'out-of-retention'
                    ? t('lic.hash.outOfRetention')
                    : lookup.data.reason === 'not-found'
                      ? t('lic.hash.notFound', { ledger: license.ledger })
                      : t('lic.hash.error')}
                </strong>
                {lookup.data.reason === 'out-of-retention' ? (
                  <span className="muted small block">{t('lic.hash.outOfRetentionNote', { ledger: license.ledger })}</span>
                ) : null}
              </>
            ) : null}
          </dd>
        </div>
        <div>
          <dt>{t('lic.links.buyer')}</dt>
          <dd className="wrap">
            <ExplorerLink kind="account" value={license.buyer} />
          </dd>
        </div>
        <div>
          <dt>{t('lic.links.contract')}</dt>
          <dd className="wrap">
            <ExplorerLink kind="contract" value={contractId} />
          </dd>
        </div>
      </dl>
      <p className="muted small">{t('lic.hash.note')}</p>
    </div>
  )
}
