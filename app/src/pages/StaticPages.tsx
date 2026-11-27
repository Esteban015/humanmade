import { ButtonLink } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { t, type TextKey } from '../i18n'
import { paths } from '../router/routes'

export function Placeholder({ title, body, params }: { title: TextKey; body: TextKey; params?: Record<string, string> }) {
  return (
    <div className="container section">
      <h1>{t(title)}</h1>
      <EmptyState title={t('route.soon.title')} action={<ButtonLink to={paths.marketplace}>{t('nav.marketplace')}</ButtonLink>}>
        {t(body, params)}
      </EmptyState>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="container section" data-testid="route-not-found">
      <h1>{t('route.notFound')}</h1>
      <EmptyState title={t('route.notFound')} action={<ButtonLink to={paths.home}>{t('route.goHome')}</ButtonLink>}>
        {t('route.notFoundBody')}
      </EmptyState>
    </div>
  )
}
