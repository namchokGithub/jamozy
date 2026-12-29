import type { PropsWithChildren } from 'react'
import { Mascot } from './Mascot'

interface EmptyStateProps extends PropsWithChildren {
  title?: string
  className?: string
}

/** Fills a place that has nothing to show yet, with the mascot. */
export function EmptyState({
  title,
  className = '',
  children,
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-3xl bg-card px-6 py-8 text-center shadow-card ${className}`}
    >
      <Mascot className="mx-auto w-24" />
      {title && <p className="mt-3 font-semibold text-ink-soft">{title}</p>}
      <div className="mx-auto mt-2 max-w-sm space-y-1 text-sm text-muted">
        {children}
      </div>
    </div>
  )
}
