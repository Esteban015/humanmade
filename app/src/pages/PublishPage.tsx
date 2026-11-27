import { t } from '../i18n'
import { PublishWizard } from '../publish/PublishWizard'

export function PublishPage() {
  return (
    <div className="container section">
      <div className="pagehead">
        <h1>{t('pub.title')}</h1>
        <p className="lead">{t('pub.lead')}</p>
      </div>
      <PublishWizard />
    </div>
  )
}
