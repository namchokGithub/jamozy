import { doc, getDoc, type Firestore } from 'firebase/firestore'
import { db } from '../firebase'
import type { PeriodStats } from '../../../domain/models/player-stats'
import type { PeriodStatsRepository } from '../../../domain/repositories/period-stats-repository'

export class FirebasePeriodStatsRepository implements PeriodStatsRepository {
  constructor(private readonly firestore: Firestore = db) {}

  getDailyStats(userId: string, dates: string[]) {
    return this.read(userId, 'dailyStats', dates)
  }

  getMonthlyStats(userId: string, months: string[]) {
    return this.read(userId, 'monthlyStats', months)
  }

  private async read(
    userId: string,
    collection: 'dailyStats' | 'monthlyStats',
    ids: string[],
  ): Promise<Record<string, PeriodStats>> {
    const snapshots = await Promise.all(
      ids.map((id) =>
        getDoc(doc(this.firestore, 'users', userId, collection, id)),
      ),
    )
    return Object.fromEntries(
      snapshots.flatMap((snapshot, index) =>
        snapshot.exists() ? [[ids[index], snapshot.data() as PeriodStats]] : [],
      ),
    )
  }
}
