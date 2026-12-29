import { describe, expect, it, vi } from 'vitest'
import { getProfileSummary } from './get-profile-summary'
import { FakeUserProfileRepository } from '../test/fakes'
import {
  defaultUserProfile,
  type UserProfile,
  type UserStats,
} from '../domain/models/user-profile'
import { deviceTimeZone, emptyPlayerStats } from '../domain/models/player-stats'
import { emptySessionAggregate } from '../domain/models/session-aggregate'

const sampleStats: UserStats = {
  lessonsCompleted: 12,
  wordsPracticed: 84,
  averageAccuracy: 91.5,
  bestAccuracy: 100,
  averageSpeedWpm: 22,
  totalTypingTimeSeconds: 3600,
}

describe('getProfileSummary', () => {
  it('returns zeroed exp/level/stats for a user with no profile yet', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    const now = new Date('2026-01-01')

    const summary = await getProfileSummary(userProfileRepo, 'user1', now)

    expect(summary).toEqual({
      exp: 0,
      currentExp: 0,
      rebirthCount: 0,
      perkPointsEarned: 0,
      level: 1,
      expIntoLevel: 0,
      expToNextLevel: 50,
      stats: defaultUserProfile('user1', now).stats,
      sessionAggregate: emptySessionAggregate(),
      playerStats: emptyPlayerStats(),
      timeZone: deviceTimeZone(),
    })
  })

  it("returns an existing profile's exp/stats unchanged, with level derived", async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    const profile: UserProfile = {
      ...defaultUserProfile('user1', new Date('2025-01-01')),
      progression: undefined,
      exp: 250,
      stats: sampleStats,
    }
    await userProfileRepo.saveUserProfile('user1', profile)

    const summary = await getProfileSummary(userProfileRepo, 'user1')

    expect(summary).toEqual({
      exp: 250,
      currentExp: 250,
      rebirthCount: 0,
      perkPointsEarned: 0,
      level: 3,
      expIntoLevel: 85,
      expToNextLevel: 187,
      stats: sampleStats,
      sessionAggregate: emptySessionAggregate(),
      playerStats: emptyPlayerStats(),
      timeZone: deviceTimeZone(),
    })
  })

  it('adds raw session counters to compatible totals without averaging legacy values', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    await userProfileRepo.saveUserProfile('user1', {
      ...defaultUserProfile('user1', new Date('2025-01-01')),
      progression: undefined,
      exp: 250,
      stats: sampleStats,
      sessionAggregate: {
        exp: 120,
        exercisesAttempted: 4,
        acceptedKeystrokes: 30,
        rejectedKeystrokes: 2,
        totalTypingTimeSeconds: 90,
        bestAccuracy: 93.75,
      },
    })

    const summary = await getProfileSummary(userProfileRepo, 'user1')

    expect(summary.exp).toBe(370)
    expect(summary.stats.wordsPracticed).toBe(88)
    expect(summary.stats.totalTypingTimeSeconds).toBe(3690)
    expect(summary.stats.averageAccuracy).toBe(91.5)
  })

  it('derives all profile metrics from session raw counters when the legacy baseline is empty', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    await userProfileRepo.saveUserProfile('user1', {
      ...defaultUserProfile('user1', new Date('2025-01-01')),
      sessionAggregate: {
        exp: 270,
        exercisesAttempted: 12,
        acceptedKeystrokes: 34,
        rejectedKeystrokes: 6,
        totalTypingTimeSeconds: 180,
        bestAccuracy: 100,
      },
    })

    const summary = await getProfileSummary(userProfileRepo, 'user1')

    expect(summary.stats).toEqual({
      lessonsCompleted: 0,
      wordsPracticed: 12,
      averageAccuracy: 85,
      bestAccuracy: 100,
      averageSpeedWpm: 2.2666666666666666,
      totalTypingTimeSeconds: 180,
    })
  })

  it('derives WPM from session typing time when a legacy profile stored zero', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    await userProfileRepo.saveUserProfile('user1', {
      ...defaultUserProfile('user1', new Date('2025-01-01')),
      progression: undefined,
      exp: 250,
      sessionAggregate: {
        exp: 120,
        exercisesAttempted: 4,
        acceptedKeystrokes: 30,
        rejectedKeystrokes: 2,
        totalTypingTimeSeconds: 90,
        typingSeconds: 60,
        bestAccuracy: 93.75,
      },
    })

    const summary = await getProfileSummary(userProfileRepo, 'user1')

    expect(summary.stats.averageAccuracy).toBe(0)
    expect(summary.stats.averageSpeedWpm).toBe(6)
  })

  it('derives level 2 at exp 164 and level 3 at exp 165 (the DEC-048 curve boundary)', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    await userProfileRepo.saveUserProfile('below', {
      ...defaultUserProfile('below', new Date('2025-01-01')),
      progression: undefined,
      exp: 164,
    })
    await userProfileRepo.saveUserProfile('at', {
      ...defaultUserProfile('at', new Date('2025-01-01')),
      progression: undefined,
      exp: 165,
    })

    const below = await getProfileSummary(userProfileRepo, 'below')
    const at = await getProfileSummary(userProfileRepo, 'at')

    expect(below.level).toBe(2)
    expect(at.level).toBe(3)
  })

  it('returns the stored playerStats and timezone', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    const playerStats = {
      ...emptyPlayerStats(),
      activeDays: 3,
      streak: { current: 2, longest: 3, lastActiveDate: '2026-10-16' },
    }
    await userProfileRepo.saveUserProfile('user1', {
      ...defaultUserProfile('user1', new Date('2025-01-01')),
      playerStats,
      timezone: 'Pacific/Kiritimati',
    })

    const summary = await getProfileSummary(userProfileRepo, 'user1')

    expect(summary.playerStats).toEqual(playerStats)
    expect(summary.timeZone).toBe('Pacific/Kiritimati')
  })

  it('never writes anything (a GET must stay a pure read)', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    const saveSpy = vi.spyOn(userProfileRepo, 'saveUserProfile')

    await getProfileSummary(userProfileRepo, 'user1')

    expect(saveSpy).not.toHaveBeenCalled()
  })

  it('treats a stored profile without stats as zero stats instead of failing', async () => {
    const userProfileRepo = new FakeUserProfileRepository()
    const { stats: _stats, ...withoutStats } = defaultUserProfile(
      'user1',
      new Date('2026-01-01'),
    )
    void _stats
    await userProfileRepo.saveUserProfile('user1', withoutStats as UserProfile)

    const summary = await getProfileSummary(userProfileRepo, 'user1')

    expect(summary.stats).toMatchObject({
      lessonsCompleted: 0,
      averageAccuracy: 0,
      totalTypingTimeSeconds: 0,
    })
  })
})
