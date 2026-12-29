import { describe, expect, it, vi } from 'vitest'
import type { HomeContent } from '../domain/models/home-content'
import type { JamoStat } from '../domain/models/jamo-stat'
import type { Lesson } from '../domain/models/lesson'
import {
  emptyPeriodStats,
  emptyPlayerStats,
  type PeriodStats,
} from '../domain/models/player-stats'
import type { Progress } from '../domain/models/progress'
import {
  FakeJamoStatsRepository,
  FakeLessonRepository,
  FakePeriodStatsRepository,
  FakeUserProfileRepository,
} from '../test/fakes'
import { getProfileStats, type ProfileStatsDeps } from './get-profile-stats'
import { getProfileSummary, type ProfileSummary } from './get-profile-summary'

const now = new Date('2026-10-16T05:00:00Z')
const timeZone = 'Asia/Bangkok'
const exp = (expEarned: number): PeriodStats => ({
  ...emptyPeriodStats(),
  expEarned,
})

const makeDeps = (
  overrides: Partial<ProfileStatsDeps> = {},
): ProfileStatsDeps => ({
  periodStatsRepo: new FakePeriodStatsRepository(),
  jamoStatsRepo: new FakeJamoStatsRepository(),
  homeContentRepo: { getHomeContent: async () => null },
  lessonRepo: new FakeLessonRepository(),
  ...overrides,
})

async function read(
  deps: ProfileStatsDeps,
  options: {
    now?: Date
    summary?: Partial<ProfileSummary>
    progress?: Progress[]
  } = {},
) {
  const summary = await getProfileSummary(
    new FakeUserProfileRepository(),
    'u1',
    now,
  )
  return getProfileStats(deps, {
    userId: 'u1',
    now: options.now ?? now,
    summary: { ...summary, timeZone, ...options.summary },
    progress: options.progress ?? [],
  })
}

const completed = (lessonId: string, overrides: Partial<Progress> = {}) => ({
  lessonId,
  status: 'completed' as const,
  bestAccuracy: 80,
  bestSpeedWpm: 10,
  attempts: 1,
  lastAttemptAt: now,
  completedAt: now,
  ...overrides,
})

const homeContent = (id: string, title: string): HomeContent => ({
  schemaVersion: 1,
  exportedAt: '2026-10-01T00:00:00Z',
  course: { id: 'course', title: 'Course', description: '' },
  units: [
    {
      id: 'unit',
      title: 'Unit',
      description: '',
      order: 1,
      lessons: [{ id, title, type: 'word', order: 1, exercises: [] }],
    },
  ],
})

const lesson = (id: string, title: string): Lesson => ({
  id,
  unitId: 'unit',
  title,
  type: 'word',
  order: 1,
  exercises: [],
  status: 'published',
  createdAt: now,
  updatedAt: now,
})

describe('getProfileStats', () => {
  it('sums week days Monday..today and year months', async () => {
    const stats = await read(
      makeDeps({
        periodStatsRepo: new FakePeriodStatsRepository(
          {
            u1: {
              '2026-10-11': exp(100),
              '2026-10-12': exp(1),
              '2026-10-16': exp(2),
            },
          },
          { u1: { '2025-12': exp(100), '2026-01': exp(5), '2026-10': exp(7) } },
        ),
      }),
    )
    expect(stats.periods.today).toEqual(exp(2))
    expect(stats.periods.week).toEqual(exp(3))
    expect(stats.periods.month).toEqual(exp(7))
    expect(stats.periods.year).toEqual(exp(12))
  })

  it("dates today in the learner's zone, not UTC", async () => {
    const stats = await read(
      makeDeps({
        periodStatsRepo: new FakePeriodStatsRepository({
          u1: { '2026-10-16': exp(1), '2026-10-17': exp(2) },
        }),
      }),
      { now: new Date('2026-10-16T17:30:00Z') },
    )
    expect(stats.periods.today).toEqual(exp(2))
  })

  it('fills fields missing from stored docs with 0 in every period', async () => {
    const stored = { expEarned: 4 } as PeriodStats
    const { periods } = await read(
      makeDeps({
        periodStatsRepo: new FakePeriodStatsRepository(
          { u1: { '2026-10-16': stored } },
          { u1: { '2026-10': stored } },
        ),
      }),
    )
    expect(periods.today).toEqual(exp(4))
    expect(periods.week).toEqual(exp(4))
    expect(periods.month).toEqual(exp(4))
    expect(periods.year).toEqual(exp(4))
  })

  it('returns zeros and null rankings for a brand-new learner', async () => {
    const getHomeContent = vi.fn(async () => null)
    const stats = await read(makeDeps({ homeContentRepo: { getHomeContent } }))
    expect(stats).toEqual({
      streak: { current: 0, longest: 0 },
      periods: {
        lifetime: emptyPeriodStats(),
        today: emptyPeriodStats(),
        week: emptyPeriodStats(),
        month: emptyPeriodStats(),
        year: emptyPeriodStats(),
      },
      playerStats: emptyPlayerStats(),
      jamo: {
        mostPracticed: null,
        mostMistyped: null,
        weakest: null,
        strongest: null,
      },
      lessons: { bestAccuracy: null, mostReplayed: null },
    })
    expect(getHomeContent).not.toHaveBeenCalled()
  })

  it('takes lifetime totals and the streak from the summary and progress', async () => {
    const playerStats = {
      ...emptyPlayerStats(),
      streak: { current: 5, longest: 12, lastActiveDate: '2026-10-14' },
    }
    const stats = await read(makeDeps(), {
      summary: { exp: 9000, playerStats },
      progress: [completed('a', { attempts: 3 })],
    })
    expect(stats.periods.lifetime).toMatchObject({
      expEarned: 9000,
      lessonsCompleted: 3,
      lessonsReplayed: 2,
    })
    expect(stats.streak).toEqual({ current: 0, longest: 12 })
    expect(stats.playerStats).toEqual(playerStats)
  })

  it('ranks jamo from the stored jamo stats', async () => {
    const stat: JamoStat = {
      acceptedKeystrokes: 16,
      rejectedKeystrokes: 4,
      firstPracticedAt: now,
      lastPracticedAt: now,
    }
    const { jamo } = await read(
      makeDeps({
        jamoStatsRepo: new FakeJamoStatsRepository({ u1: { ㄱ: stat } }),
      }),
    )
    expect(jamo.weakest).toEqual({
      jamo: 'ㄱ',
      attempts: 20,
      rejected: 4,
      mistakeRate: 0.2,
    })
  })

  it('keeps the page data when jamo stats fail', async () => {
    const stats = await read(
      makeDeps({
        periodStatsRepo: new FakePeriodStatsRepository({
          u1: { '2026-10-16': exp(2) },
        }),
        jamoStatsRepo: {
          getJamoStats: async () => Promise.reject(new Error('offline')),
        },
      }),
    )
    expect(stats.jamo.weakest).toBeNull()
    expect(stats.periods.today).toEqual(exp(2))
  })

  it('titles each ranked lesson from Home content first, then lessonRepo', async () => {
    const { lessons } = await read(
      makeDeps({
        homeContentRepo: {
          getHomeContent: async () => homeContent('best', 'Home title'),
        },
        lessonRepo: new FakeLessonRepository([
          lesson('best', 'Path title'),
          lesson('replayed', 'Replayed title'),
        ]),
      }),
      {
        progress: [
          completed('best', { bestAccuracy: 99 }),
          completed('replayed', { attempts: 4 }),
        ],
      },
    )
    expect(lessons).toEqual({
      bestAccuracy: { lessonId: 'best', title: 'Home title', bestAccuracy: 99 },
      mostReplayed: {
        lessonId: 'replayed',
        title: 'Replayed title',
        replays: 3,
      },
    })
  })

  it('falls back to lessonRepo when Home content fails', async () => {
    const { lessons } = await read(
      makeDeps({
        homeContentRepo: {
          getHomeContent: async () => Promise.reject(new Error('offline')),
        },
        lessonRepo: new FakeLessonRepository([lesson('a', 'Path title')]),
      }),
      { progress: [completed('a')] },
    )
    expect(lessons.bestAccuracy?.title).toBe('Path title')
  })

  it('shows Unknown lesson when the lesson is missing or its read fails', async () => {
    const progress = [completed('a')]
    const missing = await read(makeDeps(), { progress })
    expect(missing.lessons.bestAccuracy?.title).toBe('Unknown lesson')

    const failed = await read(
      makeDeps({
        lessonRepo: {
          getLessonsByUnitId: async () => [],
          getLessonById: async () => Promise.reject(new Error('offline')),
        },
      }),
      { progress },
    )
    expect(failed.lessons.bestAccuracy?.title).toBe('Unknown lesson')
  })

  it('rejects when period stats fail', async () => {
    const failing = async () => Promise.reject(new Error('offline'))
    await expect(
      read(
        makeDeps({
          periodStatsRepo: { getDailyStats: failing, getMonthlyStats: failing },
        }),
      ),
    ).rejects.toThrow('offline')
  })
})
