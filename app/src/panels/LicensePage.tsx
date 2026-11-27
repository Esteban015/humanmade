import { AddressChip } from '../components/AddressChip'
import { ButtonLink } from '../components/Button'
import { ErrorState } from '../components/ErrorState'
import { Skeleton } from '../components/Skeleton'
import { getConfigResult } from '../config'
import { loadLicenseView, type LicenseView, type PanelClient } from '../data/panels'
import type { HashDeps } from '../data/txHash'
import { getReadClient } from '../data/useRegistry'
import { useAsync } from '../hooks/useAsync'
import { t, type TextKey } from '../i18n'
import { bytesToHex, formatUnixSeconds } from '../lib/hex'
import { formatXlm } from '../lib/xlm'
import { paths } from '../router/routes'
import { Link } from '../router/Router'
import { verifyLicenseTerms, type LicenseTermsCheck } from './verifyLicense'
import { LicenseEvidence } from './LicenseEvidence'
import { useLicenseHash } from './useHash'

export type LicenseLoadState = { status: 'loading' } | { status: 'error' } | LicenseView

export function LicenseVerifyView({ licenseId, load, onRetry, hashDeps, check }: { licenseId: bigint; load: LicenseLoadState; onRetry: () => void; hashDeps?: HashDeps; check?: LicenseTermsCheck }) {
  const back = (
    <p>
      <ButtonLink to={paths.marketplace} variant="ghost">
        ← {t('work.back')}
      </ButtonLink>
    </p>
  )
  const notice = (
    <p className="notice" role="note" data-testid="license-notice">
      {t('license.notice')}
    </p>
  )
  return (
    <div className="container section" data-testid="license-verify">
      {back}
      <h1>{t('license.title')}</h1>
      {notice}
      {load.status === 'loading' ? <Skeleton lines={5} label={t('license.loading')} /> : null}
      {load.status === 'error' ? (
        <div data-testid="license-error">
          <ErrorState title={t('license.error.title')} onRetry={onRetry}>
            {t('panel.error.body')}
          </ErrorState>
        </div>
      ) : null}
      {load.status === 'contract-error' ? (
        <div data-testid="license-not-found" data-code={load.code ?? ''}>
          <ErrorState title={t('license.notFound.title')}>
            {load.code !== null && load.code >= 1 && load.code <= 17 ? t(`contract.err.${load.code}` as TextKey) : t('contract.err.generic')} ({t('license.id')}: {licenseId.toString()})
          </ErrorState>
        </div>
      ) : null}
      {load.status === 'ok' ? <LicenseBody view={load} hashDeps={hashDeps} check={check} /> : null}
    </div>
  )
}

function LicenseBody({ view, hashDeps, check }: { view: Extract<LicenseView, { status: 'ok' }>; hashDeps?: HashDeps; check?: LicenseTermsCheck }) {
  const { license, work } = view
  const lookup = useLicenseHash(license, hashDeps)
  return (
    <article className="detail" aria-labelledby="lic-title" data-testid="license-detail">
      <h2 id="lic-title">{t('lic.row.title', { id: license.id.toString() })}</h2>
      <dl className="facts facts--stack">
        <div>
          <dt>{t('lic.work')}</dt>
          <dd className="plain">
            <Link to={paths.work(license.work_id)}>{work ? work.title : t('lic.workUnreadable')}</Link> <span className="muted small">(#{license.work_id.toString()})</span>
          </dd>
        </div>
        <div>
          <dt>{t('lic.buyer')}</dt>
          <dd>
            <AddressChip address={license.buyer} />
          </dd>
        </div>
        <div>
          <dt>{t('lic.holder')}</dt>
          <dd>
            <AddressChip address={license.owner} />
          </dd>
        </div>
        <div>
          <dt>{t('lic.version')}</dt>
          <dd data-testid="license-version">{t('card.versionValue', { n: license.terms_version })}</dd>
        </div>
        <div>
          <dt>{t('lic.termsHash')}</dt>
          <dd className="mono wrap" data-testid="license-terms-hash">
            {bytesToHex(license.terms_hash)}
          </dd>
        </div>
        <div>
          <dt>{t('lic.price')}</dt>
          <dd data-testid="license-price">
            <strong>{t('price.xlm', { amount: formatXlm(license.price_paid) })}</strong> <span className="muted small">({t('price.testnetNote')})</span>
          </dd>
        </div>
        <div>
          <dt>{t('lic.ai')}</dt>
          <dd>{license.ai_training_allowed ? t('work.consent.aiYes') : t('work.consent.aiNo')}</dd>
        </div>
        <div>
          <dt>{t('lic.date')}</dt>
          <dd>{formatUnixSeconds(license.purchased_at)}</dd>
        </div>
      </dl>
      <LicenseEvidence license={license} lookup={lookup} />
      <TermsSection view={view} check={check} />
      <p>
        <ButtonLink to={paths.home} variant="ghost">
          {t('license.back')}
        </ButtonLink>
      </p>
    </article>
  )
}

function TermsSection({ view, check }: { view: Extract<LicenseView, { status: 'ok' }>; check?: LicenseTermsCheck }) {
  const cfg = getConfigResult()
  const { work, terms, license } = view
  const { state } = useAsync<LicenseTermsCheck>(async () => {
    if (check) return check
    if (!work || !terms) return { status: 'unreadable' }
    if (!cfg.ok) throw new Error('config')
    return verifyLicenseTerms(license, work, terms, cfg.config)
  }, `terms:${license.id.toString()}`)
  const res: LicenseTermsCheck = state.status === 'loading' ? { status: 'running' } : state.status === 'error' ? { status: 'error' } : state.data
  const uiState = res.status === 'running' ? 'pending' : res.status === 'verified' && res.licenseMatches !== false ? 'ok' : 'failed'
  return (
    <section aria-labelledby="lic-terms-h" className="verify" aria-live="polite" data-testid="license-terms-verification" data-state={uiState}>
      <h3 id="lic-terms-h">{t('license.terms.title')}</h3>
      {res.status === 'running' ? <Skeleton lines={2} label={t('license.terms.verifying')} /> : null}
      {res.status === 'unreadable' ? <p className="notice notice--warn">{t('license.terms.unreadable')}</p> : null}
      {res.status === 'error' ? (
        <p className="notice notice--warn" role="alert">
          {t('license.terms.error')}
        </p>
      ) : null}
      {res.status === 'mismatch' ? (
        <p className="notice notice--danger" role="alert">
          <strong>{t('license.terms.mismatch')}</strong>
        </p>
      ) : null}
      {res.status === 'template-invalid' ? (
        <p className="notice notice--danger" role="alert">
          {t('license.terms.invalid')}
        </p>
      ) : null}
      {res.status === 'verified' ? (
        <>
          {res.licenseMatches === false ? (
            <p className="notice notice--danger" role="alert">
              <strong>{t('license.terms.licenseMismatch')}</strong>
            </p>
          ) : (
            <p className="notice notice--ok">
              <strong>{t('license.terms.matchOk')}</strong>
            </p>
          )}
          <p className="muted small">
            {t('license.terms.template')}: <span className="mono wrap">{res.template.sha256}</span>
          </p>
          <h4>{t('license.terms.show')}</h4>
          {/* Texto preformateado: sin renderer de Markdown ni HTML (guia INC3 sec. 12.4). */}
          <pre className="terms" tabIndex={0} aria-label={t('license.terms.show')}>
            {res.templateText}
          </pre>
        </>
      ) : null}
    </section>
  )
}

export function LicensePage({ licenseId, client, hashDeps }: { licenseId: bigint; client?: PanelClient; hashDeps?: HashDeps }) {
  const { state, reload } = useAsync<LicenseView>(() => loadLicenseView(client ?? (getReadClient() as unknown as PanelClient), licenseId), licenseId.toString())
  const load: LicenseLoadState = state.status === 'loading' ? { status: 'loading' } : state.status === 'error' ? { status: 'error' } : state.data
  return <LicenseVerifyView licenseId={licenseId} load={load} onRetry={reload} hashDeps={hashDeps} />
}
