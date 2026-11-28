// Media de una obra (INC4A-UX-SPEC 4.2-4.4): imagen solo si resolvePreview cumple sus 4 condiciones; si no, fallback
// accesible con isotipo y patron CSS. Nunca simula una imagen de la obra.
import type { Work } from '../contract'
import { t } from '../i18n'
import { previewForWork } from '../media/bundledAssets'

export type MediaKind = 'card' | 'detail'

const IDS = {
  card: { img: 'listing-image', fallback: 'listing-fallback', caption: 'listing-image-caption' },
  detail: { img: 'work-image', fallback: 'work-image-fallback', caption: 'work-image-caption' },
} as const

export function WorkMedia({ work, kind }: { work: Pick<Work, 'id' | 'content_hash'>; kind: MediaKind }) {
  const preview = previewForWork(work)
  const ids = IDS[kind]
  if (!preview) {
    return (
      <div className="media media--fallback">
        <div role="img" aria-label={t('media.fallback')} className="art-fallback" data-testid={ids.fallback}>
          <img src="/brand/isotype.svg" alt="" aria-hidden="true" width={120} height={120} />
        </div>
      </div>
    )
  }
  return (
    <figure className="media">
      <div className="media__frame">
        <img src={preview.src} alt={t('media.aiAlt')} width={1000} height={750} loading={kind === 'card' ? 'lazy' : 'eager'} data-testid={ids.img} />
      </div>
      <figcaption className="media__caption small" data-testid={ids.caption}>
        {t('media.aiCaption')}
      </figcaption>
    </figure>
  )
}
