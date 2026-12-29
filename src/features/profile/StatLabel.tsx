import type { LucideIcon } from 'lucide-react'
import { accents, type Accent } from './profile-styles'

/** The `dt` of a stat. `stacked` puts the icon above for narrow columns. */
export function StatLabel({
  icon: Icon,
  accent,
  label,
  stacked = false,
}: {
  icon: LucideIcon
  accent: Accent
  label: string
  stacked?: boolean
}) {
  return (
    <dt
      className={`flex gap-2 text-sm font-semibold text-muted ${stacked ? 'flex-col items-start' : 'items-center'}`}
    >
      <span className={`shrink-0 rounded-full p-1.5 ${accents[accent]}`}>
        <Icon aria-hidden="true" size={16} />
      </span>
      {label}
    </dt>
  )
}
