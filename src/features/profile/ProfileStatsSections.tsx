import { Link } from 'react-router'
import {
  Award,
  CalendarCheck,
  CalendarDays,
  Flame,
  Keyboard,
  Repeat,
  Sparkles,
  Sprout,
  Star,
  Target,
  Trophy,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import type { ProfileStats } from '../../application/get-profile-stats'
import {
  MIN_RANKED_JAMO_ATTEMPTS,
  type RankedJamo,
} from '../../domain/models/jamo-stat'
import type { DatedRecord, PlayerStats } from '../../domain/models/player-stats'
import { formatCount, formatCounted, formatExp } from './format-exp'
import { formatPeriod } from './format-period'
import { cardClass, pillLinkClass, type Accent } from './profile-styles'
import { SectionHeader } from './SectionHeader'
import { StatLabel } from './StatLabel'

interface StatRow {
  label: string
  icon: LucideIcon
  accent: Accent
}

export function StreakBadge({ streak }: { streak: ProfileStats['streak'] }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <p className="flex items-center gap-1.5 font-bold text-ink">
        <Flame aria-hidden="true" size={18} className="text-coral-600" />
        <span>
          {streak.current > 0
            ? `${formatCount(streak.current)} day streak`
            : 'Start a streak today'}
        </span>
      </p>
      {streak.longest > 0 && (
        <p className="font-medium text-muted">
          Longest {formatCount(streak.longest)}
        </p>
      )}
    </div>
  )
}

interface RecordValue {
  value: string
  detail?: string
}

function datedValue(
  record: DatedRecord | null,
  format: (value: number) => string,
): RecordValue {
  return record
    ? {
        value: format(record.value),
        detail: `· ${formatPeriod(record.period)}`,
      }
    : { value: '—' }
}

const expAmount = (value: number) => `${formatExp(value)} EXP`

const recordRows: (StatRow & {
  read: (stats: PlayerStats) => RecordValue
})[] = [
  {
    label: 'Perfect streak',
    icon: Star,
    accent: 'coral',
    read: ({ perfectStreak }) => ({
      value: formatCount(perfectStreak.current),
      detail: `/ best ${formatCount(perfectStreak.longest)}`,
    }),
  },
  {
    label: 'Active days',
    icon: CalendarCheck,
    accent: 'mint',
    read: ({ activeDays }) => ({ value: formatCount(activeDays) }),
  },
  {
    label: 'Most EXP in a day',
    icon: Sparkles,
    accent: 'lavender',
    read: ({ records }) => datedValue(records.mostExpDay, expAmount),
  },
  {
    label: 'Most EXP in a month',
    icon: CalendarDays,
    accent: 'coral',
    read: ({ records }) => datedValue(records.mostExpMonth, expAmount),
  },
  {
    label: 'Most lessons in a day',
    icon: Trophy,
    accent: 'mint',
    read: ({ records }) => datedValue(records.mostLessonsDay, formatCount),
  },
]

export function RecordsSection({ playerStats }: { playerStats: PlayerStats }) {
  return (
    <section className="mt-10" aria-label="Records">
      <SectionHeader eyebrow="PERSONAL BESTS">Your records</SectionHeader>
      <dl
        className={`${cardClass} mt-4 grid gap-x-4 gap-y-6 p-5 sm:grid-cols-2 lg:grid-cols-3`}
      >
        {recordRows.map(({ label, icon, accent, read }) => {
          const { value, detail } = read(playerStats)
          return (
            <div key={label} className="min-w-0">
              <StatLabel icon={icon} accent={accent} label={label} />
              <dd className="mt-2 text-xl font-bold text-ink">
                {value}
                {detail && (
                  <span className="text-sm font-medium text-muted">
                    {' '}
                    {detail}
                  </span>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}

const recentAccuracy = (item: RankedJamo) =>
  Math.round((1 - item.mistakeRate) * 100)

const unranked = {
  text: 'Practice more',
  hint: `Ranks start at ${MIN_RANKED_JAMO_ATTEMPTS} attempts`,
}

const jamoRows: (StatRow & {
  key: keyof ProfileStats['jamo']
  detail: (item: RankedJamo) => string
  empty: { text: string; hint?: string }
  needsPractice?: (item: RankedJamo) => boolean
})[] = [
  {
    key: 'mostPracticed',
    label: 'Most practiced',
    icon: Keyboard,
    accent: 'lavender',
    detail: (item) => formatCounted(item.attempts, 'attempt'),
    empty: { text: 'Not yet' },
  },
  {
    key: 'mostMistyped',
    label: 'Most mistyped',
    icon: Undo2,
    accent: 'coral',
    detail: (item) => formatCounted(item.rejected, 'mistake'),
    empty: { text: 'Not yet' },
  },
  {
    key: 'weakest',
    label: 'Weakest',
    icon: Sprout,
    accent: 'mint',
    detail: (item) => `${recentAccuracy(item)}% recent accuracy`,
    empty: unranked,
    // Same rounded limit as the red and yellow keys of the Review grid.
    needsPractice: (item) => recentAccuracy(item) < 90,
  },
  {
    key: 'strongest',
    label: 'Strongest',
    icon: Award,
    accent: 'lavender',
    detail: (item) => `${recentAccuracy(item)}% recent accuracy`,
    empty: unranked,
  },
]

export function JamoRankingsSection({ jamo }: { jamo: ProfileStats['jamo'] }) {
  return (
    <section className="mt-10" aria-label="Jamo rankings">
      <SectionHeader eyebrow="KEY BY KEY">Your jamo</SectionHeader>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {jamoRows.map(
          ({ key, label, icon, accent, detail, empty, needsPractice }) => {
            const item = jamo[key]
            return (
              <div key={key} className={`${cardClass} min-w-0 p-4 sm:p-5`}>
                <StatLabel icon={icon} accent={accent} label={label} stacked />
                {item ? (
                  <>
                    <dd lang="ko" className="mt-2 text-4xl font-bold text-ink">
                      {item.jamo}
                    </dd>
                    <dd className="mt-1 text-sm font-medium text-muted">
                      {detail(item)}
                    </dd>
                    {needsPractice?.(item) && (
                      <dd className="mt-3">
                        <Link
                          to={`/review/weak-jamo?jamo=${encodeURIComponent(item.jamo)}`}
                          className={pillLinkClass}
                        >
                          Practice <span lang="ko">{item.jamo}</span>
                        </Link>
                      </dd>
                    )}
                  </>
                ) : (
                  <>
                    <dd className="mt-2 text-base font-bold text-ink">
                      {empty.text}
                    </dd>
                    {empty.hint && (
                      <dd className="mt-1 text-sm font-medium text-muted">
                        {empty.hint}
                      </dd>
                    )}
                  </>
                )}
              </div>
            )
          },
        )}
      </dl>
    </section>
  )
}

const lessonRows: (StatRow & {
  read: (
    lessons: ProfileStats['lessons'],
  ) => { title: string; detail: string } | null
  empty: string
})[] = [
  {
    label: 'Best accuracy',
    icon: Target,
    accent: 'mint',
    read: ({ bestAccuracy }) =>
      bestAccuracy && {
        title: bestAccuracy.title,
        detail: `${Math.round(bestAccuracy.bestAccuracy)}%`,
      },
    empty: 'Complete a lesson to see this',
  },
  {
    label: 'Most replayed',
    icon: Repeat,
    accent: 'coral',
    read: ({ mostReplayed }) =>
      mostReplayed && {
        title: mostReplayed.title,
        detail: formatCounted(mostReplayed.replays, 'replay'),
      },
    empty: 'Replay a lesson to see this',
  },
]

export function LessonRankingsSection({
  lessons,
}: {
  lessons: ProfileStats['lessons']
}) {
  return (
    <section className="mt-10" aria-label="Lesson rankings">
      <SectionHeader eyebrow="LESSON BY LESSON">Your lessons</SectionHeader>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        {lessonRows.map(({ label, icon, accent, read, empty }) => {
          const entry = read(lessons)
          return (
            <div key={label} className={`${cardClass} min-w-0 p-5`}>
              <StatLabel icon={icon} accent={accent} label={label} />
              {entry ? (
                <>
                  <dd className="mt-3 text-lg font-bold wrap-anywhere text-ink">
                    {entry.title}
                  </dd>
                  <dd className="mt-1 text-sm font-medium text-muted">
                    {entry.detail}
                  </dd>
                </>
              ) : (
                <dd className="mt-3 text-base font-medium text-muted">
                  {empty}
                </dd>
              )}
            </div>
          )
        })}
      </dl>
    </section>
  )
}
