import { useState, type ReactNode } from 'react'
import type { Listing } from '../contract'
import { Badge } from '../components/Badge'
import { ButtonLink } from '../components/Button'
import { AddressChip } from '../components/AddressChip'
import { WorkMedia } from '../components/WorkMedia'
import { hasPreview } from '../media/bundledAssets'
import { ErrorState } from '../components/ErrorState'
import { ExplorerLink } from '../components/ExplorerLink'
import { PurchasePanel } from '../purchase/PurchasePanel'
import { Skeleton } from '../components/Skeleton'
import { getConfigResult } from '../config'
import { demoMetaFor, isDemoWork, isQaWork } from '../data/demoFixtures'
import { loadListing, type ListingLoad, type ReadClient } from '../data/registry'
import { getReadClient } from '../data/useRegistry'
import { useAsync } from '../hooks/useAsync'
import { t, type TextKey } from '../i18n'
import { bytesToHex, formatUnixSeconds } from '../lib/hex'
import { formatXlm } from '../lib/xlm'
import { paths } from '../router/routes'
import { termsInputFromListing } from '../terms/fromListing'
import { buildCanonicalTerms } from '../terms/canonical'
import { renderTermsMarkdown } from '../terms/renderTermsMarkdown'
import { verifyTerms, type TermsVerification } from '../terms/registry'

export type VerifyState = { status: 'running' } | { status: 'error' } | TermsVerification

export interface DetailViewProps {
  workId: bigint
  load: { status: 'loading' } | ListingLoad
  verify: VerifyState
  contractId: string
  onRetry: () => void
}

export function WorkDetailView({ workId, load, verify, contractId, onRetry }: DetailViewProps) {
  const back = (
    <p>
      <ButtonLink to={paths.marketplace} variant="ghost">
        ← {t('work.back')}
      </ButtonLink>
    </p>
  )
  if (load.status === 'loading') {
    return (
      <div className="container section">
        {back}
        <h1 className="sr-only">{t('work.loading')}</h1>
        <Skeleton lines={5} label={t('work.loading')} />
      </div>
    )
  }
  if (load.status === 'contract-error') {
    const known = load.code !== null && load.code >= 1 && load.code <= 17
    return (
      <div className="container section">
        {back}
        <ErrorState title={t('work.notFound.title')} testId="work-not-found" asH1>
          {known ? t(`contract.err.${load.code}` as TextKey) : t('contract.err.generic')}
        </ErrorState>
      </div>
    )
  }
  if (load.status === 'error') {
    return (
      <div className="container section">
        {back}
        <ErrorState title={t('work.error.title')} onRetry={onRetry} asH1>
          {t('work.error.body')}
        </ErrorState>
      </div>
    )
  }
  return (
    <div className="container section">
      {back}
      <DetailBody workId={workId} listing={load.listing} verify={verify} contractId={contractId} />
    </div>
  )
}

function Details({ summaryKey, testId, children }: { summaryKey: TextKey; testId?: string; children: ReactNode }) {
  return (
    <details className="tech" data-testid={testId}>
      <summary>{t(summaryKey)}</summary>
      <div className="tech__body">{children}</div>
    </details>
  )
}

function DetailBody({
  workId,
  listing,
  verify,
  contractId,
}: {
  workId: bigint
  listing: Listing
  verify: VerifyState
  contractId: string
}) {
  const { work, terms } = listing
  const meta = demoMetaFor(work.id)
  const qa = isQaWork(work.id)
  const aiImage = hasPreview(work)
  const consentMismatch = work.consent_ai_training_allowed !== terms.ai_training_allowed
  const [ownedId, setOwnedId] = useState<bigint | null>(null)
  const cfg = getConfigResult()
  const canonicalJson =
    verify.status === 'verified' && cfg.ok
      ? buildCanonicalTerms({ ...termsInputFromListing(listing, cfg.config), templateSha256: verify.template.sha256 })
      : null
  return (
    <article className="detail" aria-labelledby="work-title" data-testid="work-detail">
      <header className="purchase-head">
        <WorkMedia work={work} kind="detail" />
        <div className="summary" data-testid="work-summary">
          <div className="card__badges">
            <Badge tone={work.active ? 'ok' : 'warn'}>{work.active ? t('badge.active') : t('badge.inactive')}</Badge>
            <Badge tone={terms.ai_training_allowed ? 'info' : 'neutral'}>
              {terms.ai_training_allowed ? t('badge.aiYes') : t('badge.aiNo')}
            </Badge>
            {aiImage ? <Badge tone="warn">{t('badge.aiImage')}</Badge> : null}
            {isDemoWork(work.id) ? <Badge tone="demo">{t('badge.demo')}</Badge> : null}
            {qa ? <Badge tone="qa">{t('badge.qa')}</Badge> : null}
          </div>
          <h1 id="work-title" className="plain">
            {work.title}
          </h1>
          <p className="summary__price">
            <strong className="price">{t('price.xlm', { amount: formatXlm(terms.price) })}</strong>
            <span className="muted small block">{t('price.testnetShort')}</span>
          </p>
          <dl className="facts facts--stack">
            <div>
              <dt>{t('work.summary.version')}</dt>
              <dd>{t('card.versionValue', { n: terms.version })}</dd>
            </div>
            <div>
              <dt>{t('work.holder')}</dt>
              <dd>
                <AddressChip address={work.owner} /> <span className="muted small">({t('work.summary.holderNote')})</span>
              </dd>
            </div>
            <div>
              <dt>{t('work.summary.ai')}</dt>
              <dd data-testid="terms-ai-scope">{terms.ai_training_allowed ? t('work.consent.aiYes') : t('work.consent.aiNo')}</dd>
            </div>
          </dl>
          {meta ? (
            <p className="muted small">
              {t('demo.category')}: {meta.category} ({t('badge.demoMeta')}). {t('demo.categoryNote')}
            </p>
          ) : null}
          {qa ? (
            <p className="notice notice--qa" role="note">
              {t('work.qaBlocked')}
            </p>
          ) : ownedId !== null ? (
            <div className="summary__cta">
              <p className="notice notice--ok">{t('work.cta.owned')}</p>
              <ButtonLink to={paths.license(ownedId)} variant="secondary">
                {t('work.cta.viewLicense')}
              </ButtonLink>
            </div>
          ) : (
            <a className="btn btn--primary btn--block" href="#adquirir" data-testid="work-cta-acquire">
              {t('work.acquire')}
            </a>
          )}
        </div>
      </header>

      <p className="notice" role="note">
        {t('work.authorshipWarning')}
      </p>
      {qa ? (
        <p className="notice notice--qa" role="note">
          {t('work.qaWarning')}
        </p>
      ) : null}
      {consentMismatch ? (
        <p className="notice notice--warn" role="note">
          {t('work.consent.mismatch')}
        </p>
      ) : null}

      <section aria-labelledby="sec-desc">
        <h2 id="sec-desc">{t('work.description')}</h2>
        <p className="plain desc">{work.description}</p>
      </section>

      <section className="acquire" id="adquirir" tabIndex={-1} aria-labelledby="sec-acquire">
        <h2 id="sec-acquire">{t('work.acquire')}</h2>
        {terms.terms_uri ? (
          <dl className="facts facts--stack">
            <div>
              <dt>{t('work.terms.uri')}</dt>
              <dd className="plain mono">{terms.terms_uri}</dd>
            </div>
          </dl>
        ) : null}
        <VerifyPanel verify={verify} />
        {qa ? null : <PurchasePanel workId={workId} listing={listing} verify={verify} onOwned={setOwnedId} />}
      </section>

      <section aria-labelledby="sec-tech" data-testid="tech-details">
        <h2 id="sec-tech">{t('work.tech.title')}</h2>
        <Details summaryKey="work.tech.ids">
          <dl className="facts facts--stack">
            <div>
              <dt>{t('work.ids.workId')}</dt>
              <dd className="mono">{workId.toString()}</dd>
            </div>
            <div>
              <dt>{t('work.ids.contract')}</dt>
              <dd className="wrap">
                <ExplorerLink kind="contract" value={contractId} />
              </dd>
            </div>
            <div>
              <dt>{t('work.ids.createdAt')}</dt>
              <dd>{formatUnixSeconds(work.created_at)}</dd>
            </div>
          </dl>
        </Details>
        <Details summaryKey="work.tech.hashes">
          <dl className="facts facts--stack">
            <div>
              <dt>{t('work.ids.contentHash')}</dt>
              <dd>
                <span className="mono wrap">{bytesToHex(work.content_hash)}</span>
                <span className="muted small block">{t('work.tech.contentHashNote')}</span>
              </dd>
            </div>
            <div>
              <dt>{t('work.ids.termsHash')}</dt>
              <dd className="mono wrap">{bytesToHex(terms.terms_hash)}</dd>
            </div>
            {verify.status === 'verified' ? (
              <div>
                <dt>{t('work.verify.template')}</dt>
                <dd className="mono wrap">{verify.template.sha256}</dd>
              </div>
            ) : null}
          </dl>
        </Details>
        <Details summaryKey="work.tech.json">
          {canonicalJson !== null ? (
            <pre className="terms-pre" tabIndex={0} aria-label={t('work.tech.json')} data-testid="terms-json">
              {canonicalJson}
            </pre>
          ) : (
            <p className="muted small">{t('work.tech.jsonUnavailable')}</p>
          )}
        </Details>
        <Details summaryKey="work.tech.ledger">
          <dl className="facts facts--stack">
            <div>
              <dt>{t('work.consent.declaredAt')}</dt>
              <dd>{work.consent_declared_at === null ? t('work.consent.none') : formatUnixSeconds(work.consent_declared_at)}</dd>
            </div>
          </dl>
        </Details>
      </section>
    </article>
  )
}

function VerifyPanel({ verify }: { verify: VerifyState }) {
  return (
    <div className="verify" aria-live="polite" data-testid="terms-verification" data-state={verify.status === 'running' ? 'pending' : verify.status === 'verified' ? 'ok' : 'failed'}>
      <h3>{t('work.verify.title')}</h3>
      {verify.status === 'running' ? <Skeleton lines={2} label={t('work.verify.running')} /> : null}
      {verify.status === 'error' ? (
        <p className="notice notice--warn" role="alert">
          {t('work.verify.error')}
        </p>
      ) : null}
      {verify.status === 'mismatch' ? (
        <p className="notice notice--danger" role="alert">
          <strong>{t('work.verify.mismatch')}</strong>
        </p>
      ) : null}
      {verify.status === 'template-invalid' ? (
        <p className="notice notice--danger" role="alert">
          {t('work.verify.templateInvalid')}
        </p>
      ) : null}
      {verify.status === 'verified' ? (
        <>
          <p className="notice notice--ok">
            <strong>{t('work.verify.ok')}</strong>
          </p>
          <h3>{t('work.terms.full')}</h3>
          {/* Markdown seguro propio (sin HTML): solo presentacion; los bytes verificados siguen abajo. */}
          <div className="terms-md" data-testid="terms-rendered" role="region" aria-label={t('work.terms.full')} tabIndex={0}>
            {renderTermsMarkdown(verify.templateText)}
          </div>
          <details className="tech" data-testid="terms-exact-details">
            <summary>{t('work.terms.exact')}</summary>
            <div className="tech__body">
              <p className="muted small">{t('work.terms.exactHint')}</p>
              <p className="muted small">
                {t('work.verify.template')}: <span className="mono wrap">{verify.template.sha256}</span>
              </p>
              <pre className="terms" tabIndex={0} aria-label={t('work.terms.exact')} data-testid="terms-text">
                {verify.templateText}
              </pre>
            </div>
          </details>
        </>
      ) : null}
    </div>
  )
}

/** Verifica el hash de las condiciones en el navegador una vez cargada la obra. */
function useVerification(listing: Listing | null, key: string): VerifyState {
  const cfg = getConfigResult()
  const { state } = useAsync<TermsVerification>(async () => {
    if (!listing || !cfg.ok) throw new Error('no-listing')
    return verifyTerms(termsInputFromListing(listing, cfg.config))
  }, key)
  if (!listing) return { status: 'running' }
  if (state.status === 'loading') return { status: 'running' }
  if (state.status === 'error') return { status: 'error' }
  return state.data
}

export function WorkDetailPage({ workId, client }: { workId: bigint; client?: ReadClient }) {
  const { state, reload } = useAsync<ListingLoad>(() => loadListing(client ?? getReadClient(), workId), workId.toString())
  const load = state.status === 'loading' ? ({ status: 'loading' } as const) : state.status === 'error' ? ({ status: 'error' } as const) : state.data
  const listing = load.status === 'ok' ? load.listing : null
  const verify = useVerification(listing, `${workId.toString()}:${listing ? bytesToHex(listing.terms.terms_hash) : ''}`)
  const cfg = getConfigResult()
  return (
    <WorkDetailView
      workId={workId}
      load={load}
      verify={verify}
      contractId={cfg.ok ? cfg.config.contractId : ''}
      onRetry={reload}
    />
  )
}
