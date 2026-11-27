import type { Listing } from '../contract'
import { demoMetaFor } from '../data/demoFixtures'
import { t } from '../i18n'
import { formatXlm } from '../lib/xlm'
import { paths } from '../router/routes'
import { Link } from '../router/Router'
import { AddressChip } from './AddressChip'
import { Badge } from './Badge'
import { Card } from './Card'
import { DemoArt } from './DemoArt'

export type CardVariant = 'demo' | 'normal' | 'qa'

/** Todo el texto del creador (titulo, descripcion) se renderiza como texto plano (SEC-05). */
export function ListingCard({ listing, variant }: { listing: Listing; variant: CardVariant }) {
  const { work, terms } = listing
  const meta = demoMetaFor(work.id)
  const headingId = `work-${work.id.toString()}-title`
  return (
    <Card featured={variant === 'demo'} labelledBy={headingId} testId="listing-card" workId={work.id.toString()}>
      {meta ? <DemoArt workId={work.id} /> : null}
      <div className="card__body">
        <div className="card__badges">
          {variant === 'demo' ? <Badge tone="demo">{t('badge.demo')}</Badge> : null}
          {variant === 'qa' ? <Badge tone="qa">{t('badge.qa')}</Badge> : null}
          <Badge tone={work.active ? 'ok' : 'warn'}>{work.active ? t('badge.active') : t('badge.inactive')}</Badge>
          <Badge tone={terms.ai_training_allowed ? 'info' : 'neutral'}>
            {terms.ai_training_allowed ? t('badge.aiYes') : t('badge.aiNo')}
          </Badge>
        </div>
        <h3 id={headingId} className="card__title plain" data-testid="listing-title">
          {work.title}
        </h3>
        {meta ? (
          <p className="card__meta">
            {t('demo.category')}: {meta.category} <span className="muted">({t('badge.demoMeta')})</span>
          </p>
        ) : null}
        <p className="card__desc plain">{work.description}</p>
        <dl className="facts">
          <div>
            <dt>{t('card.holder')}</dt>
            <dd>
              <AddressChip address={work.owner} />
            </dd>
          </div>
          <div>
            <dt>{t('card.price')}</dt>
            <dd>
              <strong data-testid="listing-price">{t('price.xlm', { amount: formatXlm(terms.price) })}</strong>
            </dd>
          </div>
          <div>
            <dt>{t('card.version')}</dt>
            <dd>{t('card.versionValue', { n: terms.version })}</dd>
          </div>
        </dl>
        <p className="muted small">{t('price.testnetNote')}</p>
        <Link
          to={paths.work(work.id)}
          className="btn btn--primary"
          aria-label={t('card.openLabel', { title: work.title })}
        >
          {t('card.open')}
        </Link>
      </div>
    </Card>
  )
}
