import { describe, expect, it } from 'vitest'
import { emptyPeriodStats, emptyPlayerStats } from './player-stats'
import {
  displayStreak,
  lifetimePeriodStats,
  weekDates,
  yearMonths,
} from './profile-periods'
import type { Progress } from './progress'
import { emptySessionAggregate } from './session-aggregate'

const progressOf = (overrides: Partial<Progress>): Progress => ({
  lessonId: 'lesson',
  status: 'completed',
  bestAccuracy: 0,
  bestSpeedWpm: 0,
  attempts: 0,
  lastAttemptAt: null,
  completedAt: null,
  ...overrides,
})

describe('lifetimePeriodStats', () => {
  it('takes EXP from totalExp and lessons from completed progress attempts', () => {
    const aggregate = {
      ...emptySessionAggregate(),
      exp: 50,
      lessonsCompleted: 99,
      lessonsReplayed: 98,
      acceptedKeystrokes: 90,
      rejectedKeystrokes: 10,
      totalTypingTimeSeconds: 600,
      typingSeconds: 300,
      reviewsCompleted: 2,
      practicesCompleted: 3,
      perfectLessons: 4,
      charactersTyped: 5,
      wordsPracticed: 6,
      sentencesPracticed: 7,
    }
    const progress = [
      progressOf({ lessonId: 'a', attempts: 3 }),
      progressOf({ lessonId: 'b', attempts: 1 }),
      progressOf({ lessonId: 'c', status: 'unlocked', attempts: 4 }),
    ]
    expect(
      lifetimePeriodStats({ aggregate, totalExp: 9000, progress }),
    ).toEqual({
      expEarned: 9000,
      lessonsCompleted: 4,
      lessonsReplayed: 2,
      reviewsCompleted: 2,
      practicesCompleted: 3,
      perfectLessons: 4,
      correctKeystrokes: 90,
      incorrectKeystrokes: 10,
      charactersTyped: 5,
      wordsPracticed: 6,
      sentencesPracticed: 7,
      typingSeconds: 300,
      learningSeconds: 600,
    })
  })

  it('does not count a completed lesson without attempts as a negative replay', () => {
    expect(
      lifetimePeriodStats({
        aggregate: emptySessionAggregate(),
        totalExp: 0,
        progress: [progressOf({ attempts: 0 })],
      }),
    ).toEqual(emptyPeriodStats())
  })

  it('reads absent optional aggregate fields as 0', () => {
    const legacy = {
      exp: 5,
      exercisesAttempted: 1,
      acceptedKeystrokes: 1,
      rejectedKeystrokes: 0,
      totalTypingTimeSeconds: 1,
      bestAccuracy: 100,
    }
    expect(
      lifetimePeriodStats({ aggregate: legacy, totalExp: 5, progress: [] }),
    ).toEqual({
      ...emptyPeriodStats(),
      expEarned: 5,
      correctKeystrokes: 1,
      learningSeconds: 1,
    })
  })
})

describe('weekDates', () => {
  it('returns only today on a Monday', () => {
    expect(weekDates('2026-10-12')).toEqual(['2026-10-12'])
  })

  it('returns Monday through Sunday on a Sunday', () => {
    expect(weekDates('2026-10-18')).toEqual([
      '2026-10-12',
      '2026-10-13',
      '2026-10-14',
      '2026-10-15',
      '2026-10-16',
      '2026-10-17',
      '2026-10-18',
    ])
  })

  it('crosses a year boundary', () => {
    expect(weekDates('2026-01-01')).toEqual([
      '2025-12-29',
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
    ])
  })
})

describe('yearMonths', () => {
  it('lists January through the current month', () => {
    expect(yearMonths('2026-03-15')).toEqual(['2026-01', '2026-02', '2026-03'])
    expect(yearMonths('2026-12-31')).toHaveLength(12)
  })
})

describe('displayStreak', () => {
  const player = (lastActiveDate: string | null) => ({
    ...emptyPlayerStats(),
    streak: { current: 5, longest: 12, lastActiveDate },
  })

  it('keeps the streak when last active today', () => {
    expect(displayStreak(player('2026-10-16'), '2026-10-16')).toEqual({
      current: 5,
      longest: 12,
    })
  })

  it('keeps the streak when last active yesterday, across a month', () => {
    expect(displayStreak(player('2026-09-30'), '2026-10-01').current).toBe(5)
  })

  it('shows 0 when older than yesterday, and keeps the longest', () => {
    expect(displayStreak(player('2026-10-14'), '2026-10-16')).toEqual({
      current: 0,
      longest: 12,
    })
  })

  it('shows zeros without player stats', () => {
    expect(displayStreak(undefined, '2026-10-16')).toEqual({
      current: 0,
      longest: 0,
    })
  })
})
