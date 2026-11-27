import { t } from '../i18n'

/**
 * Ilustracion generada con SVG propio (no es una obra protegida ni esta on-chain). Determinista por work id.
 * Siempre va acompanada del rotulo "Metadato de demostracion".
 */
export function DemoArt({ workId }: { workId: bigint }) {
  const seed = Number(workId % 97n)
  const r1 = 28 + (seed % 5) * 6
  const r2 = 18 + (seed % 7) * 4
  return (
    <figure className="demoart">
      <svg viewBox="0 0 200 120" role="img" aria-label={t('badge.demoMeta')} focusable="false">
        <rect width="200" height="120" fill="var(--sage)" />
        <circle cx={60 + (seed % 4) * 12} cy="64" r={r1} fill="var(--forest)" />
        <circle cx={130 + (seed % 3) * 10} cy="52" r={r2} fill="var(--terracotta)" />
        <path d="M0 104 C50 84 110 118 200 92 L200 120 L0 120 Z" fill="var(--ivory)" opacity="0.85" />
      </svg>
      <figcaption className="demoart__cap">{t('badge.demoMeta')}</figcaption>
    </figure>
  )
}
