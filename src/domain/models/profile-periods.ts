import { dayAfter, type PeriodStats, type PlayerStats } from './player-stats'
import type { Progress } from './progress'
import type { SessionAggregate } from './session-aggregate'

// Read-side period rules for the Profile. Dates are 'YYYY-MM-DD' strings in
// the learner's zone; the math runs in UTC so the host zone never shifts them.

const DAY_MS = 86_400_000

/**
 * Lifetime totals. EXP and lesson counts come from progression and progress
 * rather than the aggregate, so they agree with the rest of the Profile.
 */
export function lifetimePeriodStats({
  aggregate,
  totalExp,
  progress,
}: {
  aggregate: SessionAggregate
  totalExp: number
  progress: Progress[]
}): PeriodStats {
  const completed = progress.filter((entry) => entry.status === 'completed')
  return {
    expEarned: totalExp,
    lessonsCompleted: completed.reduce((sum, entry) => sum + entry.attempts, 0),
    lessonsReplayed: completed.reduce(
      (sum, entry) => sum + Math.max(entry.attempts - 1, 0),
      0,
    ),
    reviewsCompleted: aggregate.reviewsCompleted ?? 0,
    practicesCompleted: aggregate.practicesCompleted ?? 0,
    perfectLessons: aggregate.perfectLessons ?? 0,
    correctKeystrokes: aggregate.acceptedKeystrokes,
    incorrectKeystrokes: aggregate.rejectedKeystrokes,
    charactersTyped: aggregate.charactersTyped ?? 0,
    wordsPracticed: aggregate.wordsPracticed ?? 0,
    sentencesPracticed: aggregate.sentencesPracticed ?? 0,
    typingSeconds: aggregate.typingSeconds ?? 0,
    learningSeconds: aggregate.totalTypingTimeSeconds,
  }
}

/** Dates of the ISO week from Monday through `today`, ascending. */
export function weekDates(today: string): string[] {
  const end = new Date(`${today}T00:00:00Z`)
  const daysSinceMonday = (end.getUTCDay() + 6) % 7
  return Array.from({ length: daysSinceMonday + 1 }, (_, index) =>
    new Date(end.getTime() - (daysSinceMonday - index) * DAY_MS)
      .toISOString()
      .slice(0, 10),
  )
}

/** Months ('YYYY-MM') from January through the month of `today`, ascending. */
export function yearMonths(today: string): string[] {
  const [year, month] = today.split('-')
  return Array.from(
    { length: Number(month) },
    (_, index) => `${year}-${String(index + 1).padStart(2, '0')}`,
  )
}

/**
 * The streak to show. The stored one changes only on submit, so it reads as 0
 * once the learner has missed a whole day.
 */
export function displayStreak(
  player: PlayerStats | undefined,
  today: string,
): { current: number; longest: number } {
  if (!player) return { current: 0, longest: 0 }
  const { current, longest, lastActiveDate: last } = player.streak
  const alive = last !== null && (last === today || dayAfter(last) === today)
  return { current: alive ? current : 0, longest }
}
