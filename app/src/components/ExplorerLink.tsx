import { explorerUrl } from '../lib/explorerUrl'
import { t } from '../i18n'

type Kind = 'tx' | 'contract' | 'account'

/**
 * Unico componente que genera enlaces externos (guia INC3 sec. 12). Si el formato no valida, muestra el valor
 * como texto sin enlace. target=_blank con rel=noopener noreferrer.
 */
export function ExplorerLink({ kind, value, children }: { kind: Kind; value: string; children?: string }) {
  const href = explorerUrl[kind](value)
  const text = children ?? value
  if (!href) {
    return (
      <span className="mono" title={t('common.unverifiedLink')}>
        {text}
      </span>
    )
  }
  return (
    <a className="link mono" href={href} target="_blank" rel="noopener noreferrer">
      {text}
      <span className="sr-only"> ({t('common.explorerTestnet')}, {t('common.external')})</span>
    </a>
  )
}
