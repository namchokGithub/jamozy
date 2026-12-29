import type { PropsWithChildren, ReactNode } from 'react'

interface PageHeadingProps extends PropsWithChildren {
  eyebrow: string
  title: ReactNode
}

/** The title of an inner page, set directly on the page background. */
export function PageHeading({ eyebrow, title, children }: PageHeadingProps) {
  return (
    <header data-focus-hide className="mt-6">
      <p className="text-sm font-semibold text-coral-600">{eyebrow}</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
        {title}
      </h1>
      {children}
    </header>
  )
}
