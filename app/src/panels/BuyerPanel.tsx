import { AddressChip } from '../components/AddressChip'
import { WorkMedia } from '../components/WorkMedia'
import { ButtonLink } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { ExplorerLink } from '../components/ExplorerLink'
import { Skeleton } from '../components/Skeleton'
import { useAsync } from '../hooks/useAsync'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { loadBuyerPanel, MAX_ITEMS, type BuyerEntry, type BuyerPanel as BuyerData, type PanelClient } from '../data/panels'
import type { HashDeps } from '../data/txHash'
import { getReadClient } from '../data/useRegistry'
import { t } from '../i18n'
import { bytesToHex, formatUnixSeconds } from '../lib/hex'
import { formatXlm } from '../lib/xlm'
import { paths } from '../router/routes'
import { Link } from '../router/Router'
import { useWallet } from '../wallet/walletContext'
import { LicenseEvidence } from './LicenseEvidence'
import { NeedsWallet } from './NeedsWallet'
import { useLicenseHash } from './useHash'

export type BuyerState = { status: 'loading' } | { status: 'error' } | { status: 'ok'; data: BuyerData }

export function LicenseRow({ entry, hashDeps }: { entry: BuyerEntry; hashDeps?: HashDeps }) {
  const { license, work } = entry
  const lookup = useLicenseHash(license, hashDeps)
  const headId = `lic-${license.id.toString()}-h`
  return (
    <li className="panel-row" data-testid="license-row" data-license-id={license.id.toString()}>
      <article aria-labelledby={headId} className="card panel-card">
        <h3 id={headId} className="plain">
          {t('lic.row.title', { id: license.id.toString() })}
        </h3>
        {work ? <WorkMedia work={work} kind="card" /> : null}
        <dl className="facts facts--stack">
          <div>
            <dt>{t('lic.work')}</dt>
            <dd className="plain">
              <Link to={paths.work(license.work_id)}>{work ? work.title : t('lic.workUnreadable')}</Link>{' '}
              <span className="muted small">(#{license.work_id.toString()})</span>
            </dd>
          </div>
          <div>
            <dt>{t('lic.version')}</dt>
            <dd>{t('card.versionValue', { n: license.terms_version })}</dd>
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
              <strong>{t('price.xlm', { amount: formatXlm(license.price_paid) })}</strong>{' '}
              <span className="muted small">({t('price.testnetNote')})</span>
            </dd>
          </div>
          <div>
            <dt>{t('lic.holder')}</dt>
            <dd>
              <AddressChip address={license.owner} />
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
        <p>
          <ButtonLink to={paths.license(license.id)} variant="secondary">
            {t('lic.openVerify')}
          </ButtonLink>
        </p>
      </article>
    </li>
  )
}

export function BuyerPanelView({ state, onRetry, hashDeps }: { state: BuyerState; onRetry: () => void; hashDeps?: HashDeps }) {
  return (
    <div className="container section" data-testid="my-licenses">
      <header className="pagehead">
        <h1>{t('buyer.title')}</h1>
        <p className="lead">{t('buyer.lead')}</p>
      </header>
      {state.status === 'loading' ? <Skeleton lines={4} label={t('panel.loading')} /> : null}
      {state.status === 'error' ? (
        <ErrorState title={t('panel.error.title')} onRetry={onRetry} testId="panel-error">
          {t('panel.error.body')}
        </ErrorState>
      ) : null}
      {state.status === 'ok' ? <BuyerBody data={state.data} hashDeps={hashDeps} /> : null}
    </div>
  )
}

function BuyerBody({ data, hashDeps }: { data: BuyerData; hashDeps?: HashDeps }) {
  return (
    <>
      <p className="muted">
        {t('panel.account')}: <ExplorerLink kind="account" value={data.buyer} /> · {t('panel.contract')}:{' '}
        <ExplorerLink kind="contract" value={DEPLOYED_CONTRACT_ID} />
      </p>
      <p className="muted small">{t('panel.notice.registered')}</p>
      {data.entries.length === 0 && data.unreadable.length === 0 ? (
        <div data-testid="panel-empty">
          <EmptyState title={t('buyer.empty.title')} action={<ButtonLink to={paths.marketplace}>{t('buyer.empty.cta')}</ButtonLink>}>
            {t('buyer.empty.body')}
          </EmptyState>
        </div>
      ) : (
        <>
          <p data-testid="license-count">{t('buyer.count', { n: data.count })}</p>
          <ul className="panel-list">
            {data.entries.map((e) => (
              <LicenseRow key={e.license.id.toString()} entry={e} hashDeps={hashDeps} />
            ))}
          </ul>
        </>
      )}
      {data.unreadable.length > 0 ? (
        <p className="notice notice--warn" role="status">
          {t('panel.unreadable', { n: data.unreadable.length, ids: data.unreadable.map((u) => `#${u.id}`).join(', ') })}
        </p>
      ) : null}
      {data.partial ? (
        <p className="notice notice--warn" role="status">
          {t('panel.partial', { n: MAX_ITEMS })}
        </p>
      ) : null}
    </>
  )
}

/** Conectada y en testnet: monta la carga. Se recarga al cambiar de cuenta o de red (epoch). */
export function BuyerPanelPage({ client, hashDeps }: { client?: PanelClient; hashDeps?: HashDeps }) {
  const w = useWallet()
  if (w.status !== 'connected' || !w.address || w.wrongNetwork) return <NeedsWallet wrongNetwork={w.wrongNetwork} title="buyer.title" />
  return <BuyerLoader key={`${w.address}:${w.epoch}`} buyer={w.address} client={client} hashDeps={hashDeps} />
}

function BuyerLoader({ buyer, client, hashDeps }: { buyer: string; client?: PanelClient; hashDeps?: HashDeps }) {
  const { state, reload } = useAsync(() => loadBuyerPanel(client ?? (getReadClient() as unknown as PanelClient), buyer), buyer)
  const view: BuyerState = state.status === 'loading' ? { status: 'loading' } : state.status === 'error' ? { status: 'error' } : { status: 'ok', data: state.data }
  return <BuyerPanelView state={view} onRetry={reload} hashDeps={hashDeps} />
}
