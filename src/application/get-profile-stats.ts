import { jamoRankings } from '../domain/models/jamo-stat'
import { lessonRankings } from '../domain/models/lesson-rankings'
import {
  addPeriodStats,
  emptyPeriodStats,
  localDateIn,
  type PeriodStats,
  type PlayerStats,
} from '../domain/models/player-stats'
import {
  displayStreak,
  lifetimePeriodStats,
  weekDates,
  yearMonths,
} from '../domain/models/profile-periods'
import type { Progress } from '../domain/models/progress'
import type { HomeContentRepository } from '../domain/repositories/home-content-repository'
import type { JamoStatsRepository } from '../domain/repositories/jamo-stats-repository'
import type { LessonRepository } from '../domain/repositories/lesson-repository'
import type { PeriodStatsRepository } from '../domain/repositories/period-stats-repository'
import type { ProfileSummary } from './get-profile-summary'

export type PeriodKey = 'lifetime' | 'today' | 'week' | 'month' | 'year'

export interface ProfileStats {
  streak: { current: number; longest: number }
  periods: Record<PeriodKey, PeriodStats>
  playerStats: PlayerStats
  jamo: ReturnType<typeof jamoRankings>
  lessons: {
    bestAccuracy: {
      lessonId: string
      title: string
      bestAccuracy: number
    } | null
    mostReplayed: { lessonId: string; title: string; replays: number } | null
  }
}

export interface ProfileStatsDeps {
  periodStatsRepo: PeriodStatsRepository
  jamoStatsRepo: JamoStatsRepository
  homeContentRepo: HomeContentRepository
  lessonRepo: LessonRepository
}

const sumOf = (docs: Record<string, PeriodStats>, ids: string[]) =>
  ids.reduce(
    (sum, id) => (docs[id] ? addPeriodStats(sum, docs[id]) : sum),
    emptyPeriodStats(),
  )

/** Titles by lesson ID; one that cannot be read is absent, never an error. */
async function lessonTitles(
  { homeContentRepo, lessonRepo }: ProfileStatsDeps,
  lessonIds: string[],
): Promise<Map<string, string>> {
  if (lessonIds.length === 0) return new Map()
  const content = await homeContentRepo.getHomeContent().catch(() => null)
  const titles = new Map(
    content?.units.flatMap(({ lessons }) =>
      lessons.map(({ id, title }) => [id, title] as const),
    ),
  )
  const missing = new Set(lessonIds.filter((id) => !titles.has(id)))
  await Promise.all(
    [...missing].map(async (id) => {
      const lesson = await lessonRepo.getLessonById(id).catch(() => null)
      if (lesson) titles.set(id, lesson.title)
    }),
  )
  return titles
}

export async function getProfileStats(
  deps: ProfileStatsDeps,
  input: {
    userId: string
    now: Date
    summary: ProfileSummary
    progress: Progress[]
  },
): Promise<ProfileStats> {
  const { userId, now, summary, progress } = input
  const today = localDateIn(now, summary.timeZone)
  const month = today.slice(0, 7)
  const week = weekDates(today)
  const year = yearMonths(today)
  const { bestAccuracy, mostReplayed } = lessonRankings(progress)
  const rankedIds = [bestAccuracy, mostReplayed].flatMap((ranked) =>
    ranked ? [ranked.lessonId] : [],
  )

  const [days, months, jamoStats, titles] = await Promise.all([
    deps.periodStatsRepo.getDailyStats(userId, week),
    deps.periodStatsRepo.getMonthlyStats(userId, year),
    deps.jamoStatsRepo.getJamoStats(userId).catch(() => ({})),
    lessonTitles(deps, rankedIds),
  ])
  const withTitle = <T extends { lessonId: string }>(ranked: T) => ({
    ...ranked,
    title: titles.get(ranked.lessonId) ?? 'Unknown lesson',
  })

  return {
    streak: displayStreak(summary.playerStats, today),
    periods: {
      lifetime: lifetimePeriodStats({
        aggregate: summary.sessionAggregate,
        totalExp: summary.exp,
        progress,
      }),
      today: sumOf(days, [today]),
      week: sumOf(days, week),
      month: sumOf(months, [month]),
      year: sumOf(months, year),
    },
    playerStats: summary.playerStats,
    jamo: jamoRankings(jamoStats),
    lessons: {
      bestAccuracy: bestAccuracy && withTitle(bestAccuracy),
      mostReplayed: mostReplayed && withTitle(mostReplayed),
    },
  }
}
