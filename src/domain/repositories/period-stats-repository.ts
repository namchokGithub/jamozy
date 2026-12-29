import type { PeriodStats } from '../models/player-stats'

export interface PeriodStatsRepository {
  /** Day docs by 'YYYY-MM-DD'; a missing doc is absent from the result. */
  getDailyStats(
    userId: string,
    dates: string[],
  ): Promise<Record<string, PeriodStats>>
  /** Month docs by 'YYYY-MM'; a missing doc is absent from the result. */
  getMonthlyStats(
    userId: string,
    months: string[],
  ): Promise<Record<string, PeriodStats>>
}
