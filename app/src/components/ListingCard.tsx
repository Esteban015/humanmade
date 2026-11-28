import type { Listing } from '../contract'
import { demoMetaFor } from '../data/demoFixtures'
import { t } from '../i18n'
import { formatXlm } from '../lib/xlm'
import { paths } from '../router/routes'
import { Link } from '../router/Router'
import { AddressChip } from './AddressChip'
import { Badge } from './Badge'
import { Card } from './Card'
import { WorkMedia } from './WorkMedia'
import { hasPreview } from '../media/bundledAssets'

export type CardVariant = 'demo' | 'normal' | 'qa'

/** Todo el texto del creador (titulo, descripcion) se renderiza como texto plano (SEC-05): nunca HTML ni Markdown. */
export function ListingCard({ listing, variant }: { listing: Listing; variant: CardVariant }) {
  const { work, terms } = listing
  const meta = demoMetaFor(work.id)
  const headingId = `work-${work.id.toString()}-title`
  const qa = variant === 'qa'
  const aiImage = hasPreview(work)
  // Obra 1: no comprable (sin CTA de compra). Obra inactiva: solo detalle.
  const cta = qa
    ? { label: t('card.openQa'), aria: t('card.openQaLabel', { title: work.title }), variant: 'secondary' as const }
    : !work.active
      ? { label: t('card.openInactive'), aria: t('card.openInactiveLabel', { title: work.title }), variant: 'secondary' as const }
      : { label: t('card.open'), aria: t('card.openLabel', { title: work.title }), variant: 'primary' as const }
  return (
    <Card featured={variant === 'demo'} labelledBy={headingId} testId="listing-card" workId={work.id.toString()}>
      <WorkMedia work={work} kind="card" />
      <div className="card__body">
        <div className="card__badges">
          <Badge tone={work.active ? 'ok' : 'warn'} testId="listing-badge-status">
            {work.active ? t('badge.active') : t('badge.inactive')}
          </Badge>
          <Badge tone={terms.ai_training_allowed ? 'info' : 'neutral'} testId="listing-badge-ai-consent">
            {terms.ai_training_allowed ? t('badge.aiYes') : t('badge.aiNo')}
          </Badge>
          {aiImage ? (
            <Badge tone="warn" testId="listing-badge-kind">
              {t('badge.aiImage')}
            </Badge>
          ) : null}
          {variant === 'demo' ? (
            <Badge tone="demo" testId="listing-badge-kind">
              {t('badge.demo')}
            </Badge>
          ) : null}
          {qa ? (
            <Badge tone="qa" testId="listing-badge-kind">
              {t('badge.qa')}
            </Badge>
          ) : null}
        </div>
        <h3 id={headingId} className="card__title plain" data-testid="listing-title">
          {work.title}
        </h3>
        <p className="card__priceline">
          <strong className="card__price" data-testid="listing-price">
            {t('price.xlm', { amount: formatXlm(terms.price) })}
          </strong>
          <span className="muted small">{t('price.testnetShort')}</span>
        </p>
        <p className="card__meta muted">
          {t('card.holder')}: <AddressChip address={work.owner} /> · {t('card.version.short', { n: terms.version })}
        </p>
        {meta ? (
          <p className="card__meta">
            {t('demo.category')}: {meta.category} <span className="muted">({t('badge.demoMeta')})</span>
          </p>
        ) : null}
        <p className="card__desc plain">{work.description}</p>
        {qa ? (
          <p className="notice notice--qa small" role="note">
            {t('card.qaNotice')}
          </p>
        ) : null}
        <Link to={paths.work(work.id)} className={`btn btn--${cta.variant} btn--block`} aria-label={cta.aria} data-testid="listing-cta">
          {cta.label}
        </Link>
      </div>
    </Card>
  )
}
