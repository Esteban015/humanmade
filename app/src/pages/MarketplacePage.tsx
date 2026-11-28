import { useCallback, useEffect, useRef, useState } from 'react'
import type { Listing } from '../contract'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { ListingCard } from '../components/ListingCard'
import { Skeleton } from '../components/Skeleton'
import { sortCatalog } from '../data/featured'
import { groupListings, isDemoWork } from '../data/demoFixtures'
import { loadListingsPage, type ReadClient } from '../data/registry'
import { getReadClient } from '../data/useRegistry'
import { t } from '../i18n'

export type MarketState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ok'; items: Listing[]; done: boolean; loadingMore: boolean; moreError: boolean }

export function MarketplaceView({
  state,
  onRetry,
  onLoadMore,
}: {
  state: MarketState
  onRetry: () => void
  onLoadMore: () => void
}) {
  return (
    <div className="container container--wide section" data-testid="marketplace">
      <header className="pagehead">
        <h1>{t('market.title')}</h1>
        <p className="lead">{t('market.lead')}</p>
      </header>
      <MarketBody state={state} onRetry={onRetry} onLoadMore={onLoadMore} />
    </div>
  )
}

function MarketBody({ state, onRetry, onLoadMore }: { state: MarketState; onRetry: () => void; onLoadMore: () => void }) {
  if (state.status === 'loading') {
    return (
      <div data-testid="marketplace-loading">
        <Skeleton lines={4} label={t('market.loading')} />
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <ErrorState title={t('market.error.title')} onRetry={onRetry} testId="marketplace-error">
        {t('market.error.body')}
      </ErrorState>
    )
  }
  const groups = groupListings(state.items)
  const available = sortCatalog([...groups.demo, ...groups.others])
  const empty = state.items.length === 0
  return (
    <>
      {empty ? <EmptyState title={t('market.empty.title')}>{t('market.empty.body')}</EmptyState> : null}
      {available.length > 0 ? (
        <section aria-labelledby="sec-available" className="listing-section" data-testid="available-listings">
          <h2 id="sec-available">{t('market.available.title')}</h2>
          <div className="grid grid--cards">
            {available.map((l) => (
              <ListingCard key={l.work.id.toString()} listing={l} variant={isDemoWork(l.work.id) ? 'demo' : 'normal'} />
            ))}
          </div>
        </section>
      ) : null}
      {groups.qa.length > 0 ? (
        <section aria-labelledby="sec-qa" className="listing-section listing-section--qa" data-testid="technical-records">
          <details className="tech-records">
            <summary id="sec-qa">{t('market.qa.title')} ({groups.qa.length})</summary>
            <p className="muted">{t('market.qa.lead')}</p>
            <div className="grid grid--cards">
              {groups.qa.map((l) => (
                <ListingCard key={l.work.id.toString()} listing={l} variant="qa" />
              ))}
            </div>
          </details>
        </section>
      ) : null}
      <div className="more" aria-live="polite">
        {state.moreError ? (
          <ErrorState title={t('market.error.title')} onRetry={onLoadMore}>
            {t('market.error.body')}
          </ErrorState>
        ) : state.done ? (
          <p className="muted">{t('market.end')}</p>
        ) : (
          <Button variant="secondary" onClick={onLoadMore} disabled={state.loadingMore}>
            {state.loadingMore ? t('market.loadingMore') : t('market.loadMore')}
          </Button>
        )}
      </div>
    </>
  )
}

export function MarketplacePage({ client }: { client?: ReadClient }) {
  const [state, setState] = useState<MarketState>({ status: 'loading' })
  const nextRef = useRef(1n)
  const busy = useRef(false)

  // Todo setState de load ocurre tras un await (nunca de forma sincrona dentro del efecto de montaje).
  const load = useCallback(
    async (first: boolean) => {
      if (busy.current) return
      busy.current = true
      if (first) nextRef.current = 1n
      try {
        const page = await loadListingsPage(client ?? getReadClient(), nextRef.current)
        nextRef.current = page.next
        setState((s) => ({
          status: 'ok',
          items: first || s.status !== 'ok' ? page.items : [...s.items, ...page.items],
          done: page.done,
          loadingMore: false,
          moreError: false,
        }))
      } catch {
        setState((s) => (first || s.status !== 'ok' ? { status: 'error' } : { ...s, loadingMore: false, moreError: true }))
      } finally {
        busy.current = false
      }
    },
    [client],
  )

  useEffect(() => {
    void load(true)
  }, [load])

  const onRetry = () => {
    if (busy.current) return
    setState({ status: 'loading' })
    void load(true)
  }
  const onLoadMore = () => {
    if (busy.current) return
    setState((s) => (s.status === 'ok' ? { ...s, loadingMore: true, moreError: false } : s))
    void load(false)
  }

  return <MarketplaceView state={state} onRetry={onRetry} onLoadMore={onLoadMore} />
}
