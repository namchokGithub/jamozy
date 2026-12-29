import type { UserProfile } from '../../domain/models/user-profile'
import type { Progress } from '../../domain/models/progress'
import type { ReviewItem } from '../../domain/models/review-item'
import type { UserProfileRepository } from '../../domain/repositories/user-profile-repository'
import type { ProgressRepository } from '../../domain/repositories/progress-repository'
import type { ReviewRepository } from '../../domain/repositories/review-repository'
import { GuestDatabase, guestDatabase } from './guest-database'
import type { JamoStats } from '../../domain/models/jamo-stat'
import type { JamoStatsRepository } from '../../domain/repositories/jamo-stats-repository'
import type { PeriodStats } from '../../domain/models/player-stats'
import type { PeriodStatsRepository } from '../../domain/repositories/period-stats-repository'
const key = (userId: string, id = '') => `${userId}:${id}`
export class LocalUserProfileRepository implements UserProfileRepository { constructor(private db: GuestDatabase = guestDatabase) {} async getUserProfile(id: string) { return this.db.get<UserProfile>('profiles', key(id)) } async saveUserProfile(id: string, p: UserProfile) { await this.db.put('profiles', key(id), p) } }
export class LocalProgressRepository implements ProgressRepository { constructor(private db: GuestDatabase = guestDatabase) {} async getProgress(u: string, l: string) { const progress = await this.db.get<Progress | { status: 'locked' }>('progress', key(u, l)); return progress?.status === 'locked' ? null : progress } async getAllProgress(u: string) { const progress = await this.db.getAll<Progress | { status: 'locked' }>('progress', key(u, '')); return progress.filter((entry): entry is Progress => entry.status !== 'locked') } async saveProgress(u: string, p: Progress) { await this.db.put('progress', key(u, p.lessonId), p) } }
export class LocalReviewRepository implements ReviewRepository { constructor(private db: GuestDatabase = guestDatabase) {} async getReviewItems(u: string) { return this.db.getAll<ReviewItem>('reviewItems', key(u, '')) } async getReviewItem(u: string, i: string) { return this.db.get<ReviewItem>('reviewItems', key(u, i)) } async addReviewItem(u: string, i: ReviewItem) { await this.db.put('reviewItems', key(u, i.id), i) } async updateReviewItem(u: string, i: ReviewItem) { await this.addReviewItem(u, i) } }
export class LocalJamoStatsRepository implements JamoStatsRepository { constructor(private db: GuestDatabase = guestDatabase) {} async getJamoStats(u: string) { return (await this.db.get<{ jamo: JamoStats }>('learnerStats', key(u, 'jamo')))?.jamo ?? {} } }
export class LocalPeriodStatsRepository implements PeriodStatsRepository {
  constructor(private db: GuestDatabase = guestDatabase) {}
  getDailyStats(u: string, dates: string[]) { return this.read('dailyStats', u, dates) }
  getMonthlyStats(u: string, months: string[]) { return this.read('monthlyStats', u, months) }
  private async read(store: 'dailyStats' | 'monthlyStats', u: string, ids: string[]): Promise<Record<string, PeriodStats>> {
    const docs = await Promise.all(ids.map((id) => this.db.get<PeriodStats>(store, key(u, id))))
    return Object.fromEntries(docs.flatMap((stats, index) => (stats ? [[ids[index], stats]] : [])))
  }
}
