import { useCallback, useEffect, useRef, useState } from 'react'
import type { Listing } from '../contract'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { ListingCard } from '../components/ListingCard'
import { Skeleton } from '../components/Skeleton'
import { groupListings } from '../data/demoFixtures'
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
    <div className="container section" data-testid="marketplace">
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
  const empty = state.items.length === 0
  return (
    <>
      {empty ? <EmptyState title={t('market.empty.title')}>{t('market.empty.body')}</EmptyState> : null}
      {groups.demo.length > 0 ? (
        <section aria-labelledby="sec-demo" className="listing-section">
          <h2 id="sec-demo">{t('market.demo.title')}</h2>
          <p className="muted">{t('market.demo.lead')}</p>
          <div className="grid grid--cards">
            {groups.demo.map((l) => (
              <ListingCard key={l.work.id.toString()} listing={l} variant="demo" />
            ))}
          </div>
        </section>
      ) : null}
      {groups.others.length > 0 ? (
        <section aria-labelledby="sec-others" className="listing-section">
          <h2 id="sec-others">{t('market.others.title')}</h2>
          <div className="grid grid--cards">
            {groups.others.map((l) => (
              <ListingCard key={l.work.id.toString()} listing={l} variant="normal" />
            ))}
          </div>
        </section>
      ) : null}
      {groups.qa.length > 0 ? (
        <section aria-labelledby="sec-qa" className="listing-section listing-section--qa">
          <h2 id="sec-qa">{t('market.qa.title')}</h2>
          <p className="muted">{t('market.qa.lead')}</p>
          <div className="grid grid--cards">
            {groups.qa.map((l) => (
              <ListingCard key={l.work.id.toString()} listing={l} variant="qa" />
            ))}
          </div>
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
