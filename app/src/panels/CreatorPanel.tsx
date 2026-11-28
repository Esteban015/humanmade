import { AddressChip } from '../components/AddressChip'
import { WorkMedia } from '../components/WorkMedia'
import { ButtonLink } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { ExplorerLink } from '../components/ExplorerLink'
import { Skeleton } from '../components/Skeleton'
import { useAsync } from '../hooks/useAsync'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { loadCreatorPanel, MAX_ITEMS, type CreatorPanel as CreatorData, type CreatorWork, type PanelClient } from '../data/panels'
import { getReadClient } from '../data/useRegistry'
import { t } from '../i18n'
import { bytesToHex, formatUnixSeconds } from '../lib/hex'
import { formatXlm } from '../lib/xlm'
import { paths } from '../router/routes'
import { Link } from '../router/Router'
import { useWallet } from '../wallet/walletContext'
import { NeedsWallet } from './NeedsWallet'

export type CreatorState = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: CreatorData }

const xlm = (stroops: bigint) => t('price.xlm', { amount: formatXlm(stroops) })

function WorkRow({ w }: { w: CreatorWork }) {
  const { work } = w
  const headId = `cw-${work.id.toString()}-h`
  return (
    <li className="panel-row" data-testid="creator-work-row" data-work-id={work.id.toString()}>
      <article aria-labelledby={headId} className="card panel-card">
        <h3 id={headId} className="plain">
          <Link to={paths.work(work.id)}>{work.title}</Link> <span className="muted small">(#{work.id.toString()})</span>
        </h3>
        <WorkMedia work={work} kind="card" />
        <p className="panel-card__line">
          <span className={work.active ? 'badge badge--ok' : 'badge badge--warn'}>{work.active ? t('badge.active') : t('badge.inactive')}</span>{' '}
          <span className="muted">{t('creator.soldCount', { n: w.licenseCount })}</span>{' '}
          <Link to={paths.work(work.id)}>{t('creator.viewWork')}</Link>
        </p>
        <dl className="facts facts--stack">
          <div>
            <dt>{t('creator.work.version')}</dt>
            <dd>{work.current_version > 0 ? t('card.versionValue', { n: work.current_version }) : t('creator.work.noVersions')}</dd>
          </div>
          <div>
            <dt>{t('creator.licensesSold')}</dt>
            <dd data-testid="creator-work-license-count">{w.licenseCount}</dd>
          </div>
          <div>
            <dt>{t('creator.work.revenue')}</dt>
            <dd data-testid="creator-work-revenue" data-stroops={w.revenue.toString()}>
              <strong>{xlm(w.revenue)}</strong>
              {w.licensesPartial ? <span className="muted small"> ({t('creator.revenue.partial')})</span> : null}
            </dd>
          </div>
        </dl>

        <h4>{t('creator.work.versions')}</h4>
        {w.versions.length === 0 ? (
          <p className="muted">{t('creator.work.noVersions')}</p>
        ) : (
          <ul className="panel-sublist" data-testid="creator-versions">
            {w.versions.map((v) => (
              <li key={v.version}>
                <strong>{t('creator.work.versionRow', { n: v.version })}</strong>{' '}
                {v.terms ? (
                  <>
                    {xlm(v.terms.price)} · {v.terms.ai_training_allowed ? t('badge.aiYes') : t('badge.aiNo')} · {t('creator.work.published')}{' '}
                    {formatUnixSeconds(v.terms.published_at)}
                    <br />
                    <span className="muted small">{t('creator.work.hash')}:</span> <span className="mono wrap small">{bytesToHex(v.terms.terms_hash)}</span>
                  </>
                ) : (
                  <span className="muted">{t('creator.work.termsUnreadable')}</span>
                )}
              </li>
            ))}
          </ul>
        )}

        <h4>{t('creator.licensesSold')}</h4>
        {w.licenses.length === 0 ? (
          <p className="muted" data-testid="creator-no-licenses">
            {t('creator.work.noLicenses')}
          </p>
        ) : (
          <ul className="panel-sublist" data-testid="creator-licenses">
            {w.licenses.map((l) => (
              <li key={l.id.toString()} data-license-id={l.id.toString()}>
                <Link to={paths.license(l.id)}>{t('creator.lic.open', { id: l.id.toString() })}</Link> · {t('creator.lic.version')}{' '}
                {l.terms_version} · {t('creator.lic.price')} {xlm(l.price_paid)} · {t('creator.lic.buyer')} <AddressChip address={l.buyer} />
              </li>
            ))}
          </ul>
        )}
      </article>
    </li>
  )
}

export function CreatorPanelView({ state, onRetry }: { state: CreatorState; onRetry: () => void }) {
  return (
    <div className="container section" data-testid="creator-panel">
      <header className="pagehead">
        <h1>{t('creator.title')}</h1>
        <p className="lead">{t('creator.lead')}</p>
      </header>
      {state.status === 'loading' ? <Skeleton lines={4} label={t('panel.loading')} /> : null}
      {state.status === 'error' ? (
        <ErrorState title={t('panel.error.title')} onRetry={onRetry} testId="panel-error">
          {t('panel.error.body')}
        </ErrorState>
      ) : null}
      {state.status === 'ok' ? <CreatorBody data={state.data} /> : null}
    </div>
  )
}

function CreatorBody({ data }: { data: CreatorData }) {
  return (
    <>
      <p className="muted">
        {t('panel.account')}: <ExplorerLink kind="account" value={data.owner} /> · {t('panel.contract')}: <ExplorerLink kind="contract" value={DEPLOYED_CONTRACT_ID} />
      </p>
      <p className="muted small">{t('panel.notice.registered')}</p>

      <section aria-labelledby="rev-h" className="revenue">
        <h2 id="rev-h">{t('creator.revenue.title')}</h2>
        <p className="revenue__total" data-testid="creator-revenue" data-stroops={data.revenue.toString()}>
          <span className="muted">{t('creator.revenue.total')}: </span>
          <strong>{xlm(data.revenue)}</strong> <span className="muted small">({t('creator.stroops', { n: data.revenue.toString() })})</span>
        </p>
        <p className="muted small" data-testid="creator-revenue-note">
          {t('creator.revenue.note')}
        </p>
        <p className="muted small">
          {t('creator.licensesSold')}: <span data-testid="creator-license-total">{data.licenseCount}</span>
        </p>
        {data.partial ? (
          <p className="notice notice--warn" role="status">
            {t('creator.revenue.partial')} {data.worksPartial || data.works.some((w) => w.licensesPartial) ? t('panel.partial', { n: MAX_ITEMS }) : ''}
          </p>
        ) : null}
      </section>

      {data.works.length === 0 && data.unreadableWorks.length === 0 ? (
        <div data-testid="panel-empty">
          <EmptyState title={t('creator.empty.title')} action={<ButtonLink to={paths.publish}>{t('creator.empty.cta')}</ButtonLink>}>
            {t('creator.empty.body')}
          </EmptyState>
        </div>
      ) : (
        <>
          <p data-testid="creator-work-count">{t('creator.worksCount', { n: data.workCount })}</p>
          <ul className="panel-list">
            {data.works.map((w) => (
              <WorkRow key={w.work.id.toString()} w={w} />
            ))}
          </ul>
        </>
      )}
      {data.unreadableWorks.length > 0 ? (
        <p className="notice notice--warn" role="status">
          {t('panel.unreadable', { n: data.unreadableWorks.length, ids: data.unreadableWorks.map((u) => `#${u.id}`).join(', ') })}
        </p>
      ) : null}
    </>
  )
}

export function CreatorPanelPage({ client }: { client?: PanelClient }) {
  const w = useWallet()
  if (w.status !== 'connected' || !w.address || w.wrongNetwork) return <NeedsWallet wrongNetwork={w.wrongNetwork} title="creator.title" />
  return <CreatorLoader key={`${w.address}:${w.epoch}`} owner={w.address} client={client} />
}

function CreatorLoader({ owner, client }: { owner: string; client?: PanelClient }) {
  const { state, reload } = useAsync(() => loadCreatorPanel(client ?? (getReadClient() as unknown as PanelClient), owner), owner)
  const view: CreatorState = state.status === 'loading' ? { status: 'loading' } : state.status === 'error' ? { status: 'error' } : { status: 'ok', data: state.data }
  return <CreatorPanelView state={view} onRetry={reload} />
}
