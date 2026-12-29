import type { PropsWithChildren, ReactNode } from 'react'

interface PageHeadingProps extends PropsWithChildren {
  eyebrow: string
  title: ReactNode
  className?: string
}

// The rounded title card Home and the Course Map open with.
export function PageHeading({
  eyebrow,
  title,
  className = '',
  children,
}: PageHeadingProps) {
  return (
    <header
      data-focus-hide
      className={`rounded-3xl border border-line-soft bg-card px-6 py-8 shadow-card ${className}`}
    >
      <p className="text-sm font-semibold text-coral-600">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1>
      {children}
    </header>
  )
}
