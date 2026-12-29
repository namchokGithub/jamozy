import type { PropsWithChildren, ReactNode } from 'react'

interface PageHeadingProps extends PropsWithChildren {
  eyebrow: string
  title: ReactNode
  /** Decoration at the right edge, such as the mascot on a result. */
  aside?: ReactNode
}

/** The title of an inner page, set directly on the page background. */
export function PageHeading({
  eyebrow,
  title,
  aside,
  children,
}: PageHeadingProps) {
  return (
    <header data-focus-hide className="mt-6 flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-coral-600">{eyebrow}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">
          {title}
        </h1>
        {children}
      </div>
      {aside}
    </header>
  )
}
