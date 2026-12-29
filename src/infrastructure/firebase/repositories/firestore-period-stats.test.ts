import type { Firestore } from 'firebase/firestore'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyPeriodStats } from '../../../domain/models/player-stats'

const documents = vi.hoisted(() => new Map<string, unknown>())

vi.mock('../firebase', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  doc: (_firestore: unknown, ...segments: string[]) => segments.join('/'),
  getDoc: async (path: string) => ({
    exists: () => documents.has(path),
    data: () => documents.get(path),
  }),
}))

import { FirebasePeriodStatsRepository } from './firestore-period-stats'

const stats = { ...emptyPeriodStats(), expEarned: 7 }

describe('FirebasePeriodStatsRepository', () => {
  const repo = new FirebasePeriodStatsRepository({} as Firestore)

  beforeEach(() => documents.clear())

  it('reads users/{uid}/dailyStats/{date} and omits missing docs', async () => {
    documents.set('users/u1/dailyStats/2026-10-15', stats)
    documents.set('users/u2/dailyStats/2026-10-16', stats)
    expect(
      await repo.getDailyStats('u1', ['2026-10-15', '2026-10-16']),
    ).toEqual({ '2026-10-15': stats })
  })

  it('reads users/{uid}/monthlyStats/{month} and omits missing docs', async () => {
    documents.set('users/u1/monthlyStats/2026-10', stats)
    expect(await repo.getMonthlyStats('u1', ['2026-09', '2026-10'])).toEqual({
      '2026-10': stats,
    })
  })
})
