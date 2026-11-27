import { ButtonLink } from '../components/Button'
import { Badge } from '../components/Badge'
import { t, type TextKey } from '../i18n'
import { paths } from '../router/routes'

const STEPS: { n: number; title: TextKey; body: TextKey }[] = [
  { n: 1, title: 'home.step1.title', body: 'home.step1.body' },
  { n: 2, title: 'home.step2.title', body: 'home.step2.body' },
  { n: 3, title: 'home.step3.title', body: 'home.step3.body' },
  { n: 4, title: 'home.step4.title', body: 'home.step4.body' },
]

function List({ keys }: { keys: TextKey[] }) {
  return (
    <ul className="checklist">
      {keys.map((k) => (
        <li key={k}>{t(k)}</li>
      ))}
    </ul>
  )
}

export function HomePage() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1 id="hero-title">{t('home.title')}</h1>
          <p className="lead">{t('home.lead')}</p>
          <div className="cta">
            <ButtonLink to={paths.marketplace}>{t('home.ctaExplore')}</ButtonLink>
            <ButtonLink to={paths.publish} variant="secondary">
              {t('home.ctaPublish')}
            </ButtonLink>
          </div>
          <p className="hero__note">
            <Badge tone="info">{t('badge.testnet')}</Badge> {t('home.testnetNote')}
          </p>
        </div>
      </section>

      <div className="container section split">
        <section aria-labelledby="h-problem">
          <h2 id="h-problem">{t('home.problem.title')}</h2>
          <p>{t('home.problem.body')}</p>
        </section>
        <section aria-labelledby="h-who">
          <h2 id="h-who">{t('home.who.title')}</h2>
          <p>{t('home.who.body')}</p>
        </section>
      </div>

      <section className="band" aria-labelledby="h-steps">
        <div className="container">
          <h2 id="h-steps">{t('home.steps.title')}</h2>
          <ol className="steps">
            {STEPS.map((s) => (
              <li key={s.n}>
                <span className="steps__n" aria-hidden="true">
                  {s.n}
                </span>
                <h3>{t(s.title)}</h3>
                <p>{t(s.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="container section split">
        <section aria-labelledby="h-creator">
          <h2 id="h-creator">{t('home.creator.title')}</h2>
          <List keys={['home.creator.1', 'home.creator.2', 'home.creator.3']} />
        </section>
        <section aria-labelledby="h-buyer">
          <h2 id="h-buyer">{t('home.buyer.title')}</h2>
          <List keys={['home.buyer.1', 'home.buyer.2', 'home.buyer.3']} />
        </section>
      </div>

      <div className="container section split">
        <section aria-labelledby="h-stellar">
          <h2 id="h-stellar">{t('home.stellar.title')}</h2>
          <List keys={['home.stellar.1', 'home.stellar.2', 'home.stellar.3']} />
        </section>
        <section aria-labelledby="h-limits">
          <h2 id="h-limits">{t('home.limits.title')}</h2>
          <p>{t('home.limits.body')}</p>
        </section>
      </div>
    </>
  )
}
