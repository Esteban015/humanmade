import type { ReactNode } from 'react'
import { t } from '../i18n'
import { Button } from './Button'

/** role="alert" para que el error se anuncie. Los mensajes son texto plano. */
export function ErrorState({
  title,
  children,
  onRetry,
  testId,
  asH1 = false,
}: {
  title: string
  children?: ReactNode
  onRetry?: () => void
  testId?: string
  /** Usar cuando el estado de error es lo unico de la pagina y no hay otro h1 (DEF-RT-1). */
  asH1?: boolean
}) {
  const H = asH1 ? 'h1' : 'h2'
  return (
    <div className="state state--error" role="alert" data-testid={testId}>
      <H className="state__title">{title}</H>
      {children ? <p className="state__body">{children}</p> : null}
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          {t('market.retry')}
        </Button>
      ) : null}
    </div>
  )
}
