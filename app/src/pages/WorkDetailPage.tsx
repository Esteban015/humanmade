import type { Listing } from '../contract'
import { Badge } from '../components/Badge'
import { ButtonLink } from '../components/Button'
import { AddressChip } from '../components/AddressChip'
import { DemoArt } from '../components/DemoArt'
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
  const consentMismatch = work.consent_ai_training_allowed !== terms.ai_training_allowed
  return (
    <article className="detail" aria-labelledby="work-title" data-testid="work-detail">
      <header className="detail__head">
        {meta ? <DemoArt workId={work.id} /> : null}
        <div>
          <div className="card__badges">
            {isDemoWork(work.id) ? <Badge tone="demo">{t('badge.demo')}</Badge> : null}
            {qa ? <Badge tone="qa">{t('badge.qa')}</Badge> : null}
            <Badge tone={work.active ? 'ok' : 'warn'}>{work.active ? t('badge.active') : t('badge.inactive')}</Badge>
            <Badge tone={terms.ai_training_allowed ? 'info' : 'neutral'}>
              {terms.ai_training_allowed ? t('badge.aiYes') : t('badge.aiNo')}
            </Badge>
          </div>
          <h1 id="work-title" className="plain">
            {work.title}
          </h1>
          <p className="holder">
            {t('work.holder')}: <AddressChip address={work.owner} />
          </p>
          {meta ? (
            <p className="muted small">
              {t('demo.category')}: {meta.category} ({t('badge.demoMeta')}). {t('demo.categoryNote')}
            </p>
          ) : null}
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

      <section aria-labelledby="sec-desc">
        <h2 id="sec-desc">{t('work.description')}</h2>
        <p className="plain">{work.description}</p>
      </section>

      <section aria-labelledby="sec-consent">
        <h2 id="sec-consent">{t('work.consent.title')}</h2>
        <dl className="facts facts--stack">
          <div>
            <dt>{t('work.consent.declaredAt')}</dt>
            <dd>
              {work.consent_declared_at === null ? t('work.consent.none') : formatUnixSeconds(work.consent_declared_at)}
            </dd>
          </div>
          <div>
            <dt>{t('work.consent.ai')}</dt>
            <dd data-testid="terms-ai-scope">{terms.ai_training_allowed ? t('work.consent.aiYes') : t('work.consent.aiNo')}</dd>
          </div>
        </dl>
        {consentMismatch ? (
          <p className="notice notice--warn" role="note">
            {t('work.consent.mismatch')}
          </p>
        ) : null}
      </section>

      <section aria-labelledby="sec-terms">
        <h2 id="sec-terms">{t('work.terms.title')}</h2>
        <dl className="facts facts--stack">
          <div>
            <dt>{t('work.terms.version')}</dt>
            <dd>{t('card.versionValue', { n: terms.version })}</dd>
          </div>
          <div>
            <dt>{t('work.terms.price')}</dt>
            <dd>
              <strong className="price">{t('price.xlm', { amount: formatXlm(terms.price) })}</strong>{' '}
              <span className="muted small">({t('price.testnetNote')})</span>
            </dd>
          </div>
          {terms.terms_uri ? (
            <div>
              <dt>{t('work.terms.uri')}</dt>
              <dd className="plain mono">{terms.terms_uri}</dd>
            </div>
          ) : null}
        </dl>
        <VerifyPanel verify={verify} />
      </section>

      <section aria-labelledby="sec-ids">
        <h2 id="sec-ids">{t('work.ids.title')}</h2>
        <dl className="facts facts--stack">
          <div>
            <dt>{t('work.ids.workId')}</dt>
            <dd className="mono">{workId.toString()}</dd>
          </div>
          <div>
            <dt>{t('work.ids.createdAt')}</dt>
            <dd>{formatUnixSeconds(work.created_at)}</dd>
          </div>
          <div>
            <dt>{t('work.ids.contentHash')}</dt>
            <dd className="mono wrap">{bytesToHex(work.content_hash)}</dd>
          </div>
          <div>
            <dt>{t('work.ids.termsHash')}</dt>
            <dd className="mono wrap">{bytesToHex(terms.terms_hash)}</dd>
          </div>
          <div>
            <dt>{t('work.ids.contract')}</dt>
            <dd className="wrap">
              <ExplorerLink kind="contract" value={contractId} />
            </dd>
          </div>
        </dl>
      </section>

      <section className="acquire" aria-labelledby="sec-acquire">
        <h2 id="sec-acquire">
          {t('work.acquire')}
        </h2>
        <PurchasePanel workId={workId} listing={listing} verify={verify} />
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
          <p className="muted small">
            {t('work.verify.template')}: <span className="mono wrap">{verify.template.sha256}</span>
          </p>
          <h4>{t('work.terms.text')}</h4>
          {/* Texto preformateado: sin renderer de Markdown ni HTML (guia INC3 sec. 12.4). */}
          <pre className="terms" tabIndex={0} aria-label={t('work.terms.text')}>
            {verify.templateText}
          </pre>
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
