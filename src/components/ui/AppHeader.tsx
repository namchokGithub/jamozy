import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

type AppHeaderProps =
  /** Inner pages: a link one level up. */
  | { backTo: string; backLabel: string; children?: never }
  /** Home: the account controls. */
  | { backTo?: never; backLabel?: never; children: ReactNode }

/** Top bar of every learner page. The logo returns Home. */
export function AppHeader({ backTo, backLabel, children }: AppHeaderProps) {
  return (
    <header
      data-app-header
      data-focus-hide
      className="flex min-h-11 items-center justify-between gap-3"
    >
      <Link
        to="/"
        className="flex items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-coral-500"
      >
        <img
          src="/templates/jamozy-hanguk-180x180.png"
          alt=""
          className="h-11 w-11 object-contain"
        />
        {/* Home needs the room on phones; the name stays for screen readers. */}
        <span
          className={`text-xl font-bold tracking-tight ${children ? 'sr-only sm:not-sr-only' : ''}`}
        >
          Jamozy
        </span>
      </Link>
      {backTo ? (
        <nav aria-label="Page navigation" className="shrink-0">
          <Link
            to={backTo}
            className="flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-surface/80 px-4 text-sm font-medium text-ink-soft shadow-sm transition-colors hover:border-line-hover hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500"
          >
            <ArrowLeft aria-hidden="true" size={15} />
            {backLabel}
          </Link>
        </nav>
      ) : (
        children
      )}
    </header>
  )
}
