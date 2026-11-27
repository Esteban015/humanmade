import type { ReactNode } from 'react'

export function Card({ children, featured = false, labelledBy, testId, workId }: { children: ReactNode; featured?: boolean; labelledBy?: string; testId?: string; workId?: string }) {
  return (
    <article className={featured ? 'card card--featured' : 'card'} aria-labelledby={labelledBy} data-testid={testId} data-work-id={workId}>
      {children}
    </article>
  )
}
