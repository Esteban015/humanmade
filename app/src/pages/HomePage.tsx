// Landing (INC4A-UX-SPEC 3). Copy en i18n; las obras destacadas se leen del contrato (nunca fixtures ni cifras).
import { useState } from 'react'
import { Badge } from '../components/Badge'
import { ButtonLink } from '../components/Button'
import { ErrorState } from '../components/ErrorState'
import { ExplorerLink } from '../components/ExplorerLink'
import { ListingCard } from '../components/ListingCard'
import { DEPLOYED_CONTRACT_ID } from '../config/deployed'
import { pickFeatured } from '../data/featured'
import { loadListingsPage, type ReadClient } from '../data/registry'
import { getReadClient } from '../data/useRegistry'
import { useAsync } from '../hooks/useAsync'
import { t, type TextKey } from '../i18n'
import { paths } from '../router/routes'

const STEPS: { title: TextKey; body: TextKey }[] = [
  { title: 'home.step1.title', body: 'home.step1.body' },
  { title: 'home.step2.title', body: 'home.step2.body' },
  { title: 'home.step3.title', body: 'home.step3.body' },
  { title: 'home.step4.title', body: 'home.step4.body' },
]

const VALUE: { title: TextKey; body: TextKey }[] = [
  { title: 'home.value.1.title', body: 'home.value.1.body' },
  { title: 'home.value.2.title', body: 'home.value.2.body' },
  { title: 'home.value.3.title', body: 'home.value.3.body' },
]

function BenefitList({ keys }: { keys: TextKey[] }) {
  return (
    <ul className="benefit-list">
      {keys.map((k) => (
        <li key={k}>{t(k)}</li>
      ))}
    </ul>
  )
}

function CtaPair({ ids = false }: { ids?: boolean }) {
  return (
    <div className="cta">
      <ButtonLink to={paths.marketplace} testId={ids ? 'hero-cta-explore' : undefined}>
        {t('home.ctaExplore')}
      </ButtonLink>
      <ButtonLink to={paths.publish} variant="secondary" testId={ids ? 'hero-cta-publish' : undefined}>
        {t('home.ctaPublish')}
      </ButtonLink>
    </div>
  )
}

function Hero() {
  // Si la imagen no carga: isotipo oscuro sobre forest-2; la etiqueta de IA permanece.
  const [failed, setFailed] = useState(false)
  return (
    <section className="hero on-dark" aria-labelledby="hero-title" data-testid="hero">
      <div className="container container--wide hero__inner">
        <div className="hero__text">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1 id="hero-title">{t('home.title')}</h1>
          <p className="hero__lead">{t('home.lead')}</p>
          <CtaPair ids />
          <p className="hero__note">
            <Badge tone="info">{t('badge.testnet')}</Badge> {t('home.testnetNote')}
          </p>
        </div>
        <figure className="hero__media">
          <div className="hero__frame">
            {failed ? (
              <div className="hero__fallback" data-testid="hero-image-fallback">
                <img src="/brand/isotype-dark.svg" alt="" aria-hidden="true" width={160} height={160} />
              </div>
            ) : (
              <img
                src="/images/hero/creative-landscape.webp"
                width={1400}
                height={1050}
                alt={t('home.hero.imageAlt')}
                fetchPriority="high"
                data-testid="hero-image"
                onError={() => setFailed(true)}
              />
            )}
          </div>
          <figcaption className="hero__ai-label small" data-testid="hero-ai-label">
            {t('home.hero.aiLabel')}
          </figcaption>
        </figure>
      </div>
    </section>
  )
}

export function FeaturedWorks({ client }: { client?: ReadClient }) {
  const { state, reload } = useAsync(() => loadListingsPage(client ?? getReadClient(), 1n), 'landing-featured')
  const featured = state.status === 'ok' ? pickFeatured(state.data.items) : []
  return (
    <section className="landing-section" aria-labelledby="h-featured" data-testid="landing-featured">
      <div className="container container--wide">
        <h2 id="h-featured">{t('home.featured.title')}</h2>
        <p className="muted">{t('home.featured.lead')}</p>
        {state.status === 'loading' ? (
          <div className="grid grid--cards" role="status" aria-live="polite">
            <span className="sr-only">{t('home.featured.loading')}</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="card card--skeleton" aria-hidden="true">
                <div className="card--skeleton__media" />
                <div className="card__body">
                  <div className="skeleton__line" style={{ width: '60%' }} />
                  <div className="skeleton__line" style={{ width: '40%' }} />
                  <div className="skeleton__line" style={{ width: '80%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {state.status === 'error' ? <ErrorState title={t('home.featured.error')} onRetry={reload} testId="featured-error" /> : null}
        {state.status === 'ok' && featured.length === 0 ? (
          <div className="state state--empty" data-testid="featured-empty">
            <p className="state__title">{t('home.featured.empty')}</p>
            <ButtonLink to={paths.publish}>{t('home.ctaPublish')}</ButtonLink>
          </div>
        ) : null}
        {featured.length > 0 ? (
          <>
            <div className="grid grid--cards">
              {featured.map((l) => (
                <ListingCard key={l.work.id.toString()} listing={l} variant="normal" />
              ))}
            </div>
            <p className="landing__more">
              <ButtonLink to={paths.marketplace} variant="secondary">
                {t('home.featured.all')}
              </ButtonLink>
            </p>
          </>
        ) : null}
      </div>
    </section>
  )
}

export function HomePage({ client }: { client?: ReadClient } = {}) {
  return (
    <div data-testid="landing">
      <Hero />

      <section className="landing-section" aria-labelledby="h-value">
        <div className="container container--wide">
          <h2 id="h-value">{t('home.value.title')}</h2>
          <div className="value-grid">
            {VALUE.map((v) => (
              <article key={v.title} className="value-card">
                <h3>{t(v.title)}</h3>
                <p>{t(v.body)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="h-steps">
        <div className="container container--wide">
          <h2 id="h-steps">{t('home.steps.title')}</h2>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="steps__n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{t(s.title)}</h3>
                <p>{t(s.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="landing-section" aria-labelledby="h-benefits">
        <div className="container container--wide">
          <h2 id="h-benefits" className="sr-only">
            {t('home.benefits.creators')} / {t('home.benefits.buyers')}
          </h2>
          <div className="split">
            <div>
              <h3>{t('home.benefits.creators')}</h3>
              <BenefitList keys={['home.benefits.creators.1', 'home.benefits.creators.2', 'home.benefits.creators.3']} />
            </div>
            <div>
              <h3>{t('home.benefits.buyers')}</h3>
              <BenefitList keys={['home.benefits.buyers.1', 'home.benefits.buyers.2', 'home.benefits.buyers.3']} />
            </div>
          </div>
        </div>
      </section>

      <FeaturedWorks client={client} />

      <section className="landing-section landing-section--paper" aria-labelledby="h-stellar">
        <div className="container container--wide">
          <h2 id="h-stellar">{t('home.stellar.title')}</h2>
          <ul className="stellar-list">
            {(['home.stellar.1', 'home.stellar.2', 'home.stellar.3'] as TextKey[]).map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ul>
          <p className="muted">
            {t('home.stellar.contract')} <ExplorerLink kind="contract" value={DEPLOYED_CONTRACT_ID} />
          </p>
        </div>
      </section>

      <section className="limits" aria-labelledby="h-limits" data-testid="landing-limits">
        <div className="container container--wide">
          <h2 id="h-limits" className="sr-only">
            {t('home.limits.title')}
          </h2>
          <p>{t('home.limits.body')}</p>
        </div>
      </section>

      <section className="cta-final on-dark" aria-labelledby="h-cta">
        <div className="container container--wide">
          <h2 id="h-cta">{t('home.cta.title')}</h2>
          <CtaPair />
        </div>
      </section>
    </div>
  )
}
