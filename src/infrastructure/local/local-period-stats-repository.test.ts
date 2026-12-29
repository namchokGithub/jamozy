import { describe, expect, it } from 'vitest'
import { emptyPeriodStats } from '../../domain/models/player-stats'
import { LocalPeriodStatsRepository } from './local-repositories'

const stats = { ...emptyPeriodStats(), expEarned: 7 }

function repoWith(records: Record<string, unknown>) {
  const db = {
    get: async (store: string, key: string) =>
      records[`${store}|${key}`] ?? null,
  }
  return new LocalPeriodStatsRepository(db as never)
}

describe('LocalPeriodStatsRepository', () => {
  it('returns only existing day docs keyed by date', async () => {
    const repo = repoWith({
      'dailyStats|u1:2026-10-15': stats,
      'dailyStats|u2:2026-10-16': stats,
    })
    expect(
      await repo.getDailyStats('u1', ['2026-10-15', '2026-10-16']),
    ).toEqual({ '2026-10-15': stats })
  })

  it('returns only existing month docs keyed by month', async () => {
    const repo = repoWith({ 'monthlyStats|u1:2026-10': stats })
    expect(await repo.getMonthlyStats('u1', ['2026-09', '2026-10'])).toEqual({
      '2026-10': stats,
    })
  })
})
