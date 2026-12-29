import { describe, expect, it } from 'vitest'
import { createLearnerRepositories } from './learner-repositories'
import {
  FakeJamoStatsRepository,
  FakePeriodStatsRepository,
  FakeProgressRepository,
  FakeReviewRepository,
  FakeSessionSubmissionRepository,
  FakeUserProfileRepository,
} from '../test/fakes'
import { emptyPeriodStats } from '../domain/models/player-stats'
import type { RebirthRepository } from '../domain/repositories/rebirth-repository'

describe('createLearnerRepositories', () => {
  it('uses Guest adapters for an active Guest session', async () => {
    const guestProgress = new FakeProgressRepository()
    const rebirth: RebirthRepository = {
      rebirth: async () => ({ status: 'ineligible', level: 1 }),
    }
    const app = createLearnerRepositories({
      sessions: {
        getActiveSession: async () => ({
          kind: 'guest',
          userId: 'guest-id' as const,
        }),
      },
      guest: {
        progressRepo: guestProgress,
        reviewRepo: new FakeReviewRepository(),
        userProfileRepo: new FakeUserProfileRepository(),
        sessionSubmissionRepo: new FakeSessionSubmissionRepository(),
        jamoStatsRepo: new FakeJamoStatsRepository({
          'guest-id': {
            ㄱ: {
              acceptedKeystrokes: 1,
              rejectedKeystrokes: 0,
              firstPracticedAt: new Date(0),
              lastPracticedAt: new Date(0),
            },
          },
        }),
        periodStatsRepo: new FakePeriodStatsRepository(
          { 'guest-id': { '2026-10-16': emptyPeriodStats() } },
          { 'guest-id': { '2026-10': emptyPeriodStats() } },
        ),
      },
      authenticated: {
        progressRepo: new FakeProgressRepository(),
        reviewRepo: new FakeReviewRepository(),
        userProfileRepo: new FakeUserProfileRepository(),
        sessionSubmissionRepo: new FakeSessionSubmissionRepository(),
        jamoStatsRepo: new FakeJamoStatsRepository(),
        periodStatsRepo: new FakePeriodStatsRepository(),
      },
      rebirth: { guest: rebirth, authenticated: rebirth },
    })
    await app.progressRepo.saveProgress('guest-id', {
      lessonId: 'lesson',
      status: 'unlocked',
      bestAccuracy: 0,
      bestSpeedWpm: 0,
      attempts: 0,
      lastAttemptAt: null,
      completedAt: null,
    })
    expect(await guestProgress.getProgress('guest-id', 'lesson')).not.toBeNull()
    expect(await app.getActiveUser()).toEqual({ uid: 'guest-id' })
    expect(
      Object.keys(await app.jamoStatsRepo.getJamoStats('guest-id')),
    ).toEqual(['ㄱ'])
    expect(
      await app.periodStatsRepo.getDailyStats('guest-id', ['2026-10-16']),
    ).toEqual({ '2026-10-16': emptyPeriodStats() })
    expect(
      await app.periodStatsRepo.getMonthlyStats('guest-id', ['2026-10']),
    ).toEqual({ '2026-10': emptyPeriodStats() })
  })
})
