import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import {
  BookOpen,
  Gauge,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react'
import type { PeriodKey } from '../../application/get-profile-stats'
import type { PeriodStats } from '../../domain/models/player-stats'
import { formatCount, formatCounted, formatExp } from './format-exp'
import { formatTypingTime } from './format-typing-time'
import { cardClass, pillLinkClass, type Accent } from './profile-styles'
import { SectionHeader } from './SectionHeader'
import { StatLabel } from './StatLabel'

const tabs: { key: PeriodKey; label: string; empty: string }[] = [
  { key: 'lifetime', label: 'Lifetime', empty: 'No practice yet' },
  { key: 'today', label: 'Today', empty: 'No practice yet today' },
  { key: 'week', label: 'Week', empty: 'No practice yet this week' },
  { key: 'month', label: 'Month', empty: 'No practice yet this month' },
  { key: 'year', label: 'Year', empty: 'No practice yet this year' },
]

const keyTargets: Record<string, (index: number) => number> = {
  ArrowRight: (index) => (index + 1) % tabs.length,
  ArrowLeft: (index) => (index - 1 + tabs.length) % tabs.length,
  Home: () => 0,
  End: () => tabs.length - 1,
}

interface Metric {
  label: string
  value: (stats: PeriodStats) => string
}

const headlineMetrics: (Metric & {
  icon: LucideIcon
  accent: Accent
  note?: (stats: PeriodStats) => string | null
})[] = [
  {
    label: 'EXP earned',
    value: (stats) => formatExp(stats.expEarned),
    icon: Sparkles,
    accent: 'coral',
  },
  {
    label: 'Lessons played',
    value: (stats) => formatCount(stats.lessonsCompleted),
    note: (stats) =>
      stats.lessonsReplayed > 0
        ? `incl. ${formatCounted(stats.lessonsReplayed, 'replay')}`
        : null,
    icon: BookOpen,
    accent: 'lavender',
  },
  {
    label: 'Accuracy',
    value: ({ correctKeystrokes, incorrectKeystrokes }) => {
      const attempts = correctKeystrokes + incorrectKeystrokes
      return attempts === 0
        ? '—'
        : `${Math.round((correctKeystrokes / attempts) * 100)}%`
    },
    icon: Target,
    accent: 'mint',
  },
  {
    label: 'Speed',
    value: ({ correctKeystrokes, learningSeconds }) =>
      learningSeconds === 0
        ? '—'
        : `${Math.round(correctKeystrokes / 5 / (learningSeconds / 60))} WPM`,
    note: (stats) => (stats.learningSeconds === 0 ? null : 'incl. pauses'),
    icon: Gauge,
    accent: 'coral',
  },
]

const detailMetrics: Metric[] = [
  { label: 'Reviews', value: (stats) => formatCount(stats.reviewsCompleted) },
  {
    label: 'Practices',
    value: (stats) => formatCount(stats.practicesCompleted),
  },
  {
    label: 'Perfect lessons',
    value: (stats) => formatCount(stats.perfectLessons),
  },
  {
    label: 'Characters typed',
    value: (stats) => formatCount(stats.charactersTyped),
  },
  { label: 'Words', value: (stats) => formatCount(stats.wordsPracticed) },
  {
    label: 'Sentences',
    value: (stats) => formatCount(stats.sentencesPracticed),
  },
  {
    label: 'Typing time',
    value: (stats) => formatTypingTime(stats.typingSeconds),
  },
  {
    label: 'Learning time',
    value: (stats) => formatTypingTime(stats.learningSeconds),
  },
]

export function PeriodStatsSection({
  periods,
}: {
  periods: Record<PeriodKey, PeriodStats>
}) {
  const [selected, setSelected] = useState<PeriodKey>('lifetime')
  const id = useId()
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const tabId = (key: PeriodKey) => `${id}-tab-${key}`
  const panelId = `${id}-panel`

  function handleKeyDown(event: KeyboardEvent, index: number) {
    // Alt+Left and Cmd+Left are browser Back.
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const next = keyTargets[event.key]?.(index)
    if (next === undefined) return
    event.preventDefault()
    setSelected(tabs[next].key)
    tabRefs.current[next]?.focus()
  }

  return (
    <section className="mt-10" aria-label="Practice by period">
      <SectionHeader eyebrow="HOW IT'S GOING">Your practice</SectionHeader>
      <div
        role="tablist"
        aria-label="Stats period"
        className="mt-4 grid grid-cols-5 rounded-2xl border border-line bg-sand p-1"
      >
        {tabs.map(({ key, label }, index) => (
          <button
            key={key}
            ref={(element) => {
              tabRefs.current[index] = element
            }}
            type="button"
            role="tab"
            id={tabId(key)}
            aria-selected={key === selected}
            aria-controls={panelId}
            tabIndex={key === selected ? 0 : -1}
            onClick={() => setSelected(key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`min-h-11 cursor-pointer rounded-xl text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500 ${
              key === selected
                ? 'bg-primary font-bold text-on-primary'
                : 'font-medium text-ink-muted hover:bg-surface hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={tabId(selected)}
        tabIndex={0}
        className={`${cardClass} mt-3 p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500`}
      >
        <PeriodMetrics
          stats={periods[selected]}
          empty={tabs.find(({ key }) => key === selected)!.empty}
        />
      </div>
    </section>
  )
}

function PeriodMetrics({
  stats,
  empty,
}: {
  stats: PeriodStats
  empty: string
}) {
  if (Object.values(stats).every((value) => value === 0)) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-medium text-muted">{empty}</p>
        <Link to="/" className={pillLinkClass}>
          Start practicing
        </Link>
      </div>
    )
  }

  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        {headlineMetrics.map(({ label, value, note, icon, accent }) => {
          const noteText = note?.(stats)
          return (
            <div key={label} className="min-w-0">
              <StatLabel icon={icon} accent={accent} label={label} stacked />
              <dd className="mt-1 text-2xl font-bold text-ink">
                {value(stats)}
              </dd>
              {noteText && (
                <dd className="text-xs font-medium text-muted">{noteText}</dd>
              )}
            </div>
          )
        })}
      </dl>
      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line-soft pt-5 sm:grid-cols-4">
        {detailMetrics.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs font-semibold text-muted">{label}</dt>
            <dd className="mt-0.5 text-base font-bold text-ink">
              {value(stats)}
            </dd>
          </div>
        ))}
      </dl>
    </>
  )
}
