import {
  getProfileSummary,
  type ProfileSummary,
} from '../../application/get-profile-summary'
import {
  getProfileStats,
  type ProfileStats,
  type ProfileStatsDeps,
} from '../../application/get-profile-stats'
import type { UserProfileRepository } from '../../domain/repositories/user-profile-repository'
import type { ProgressRepository } from '../../domain/repositories/progress-repository'

export interface ProfileLoaderData {
  summary: ProfileSummary
  stats: ProfileStats
}

export function createProfileLoader(deps: {
  userProfileRepo: UserProfileRepository
  progressRepo: ProgressRepository
  ensureUser: () => Promise<{ uid: string }>
} & ProfileStatsDeps) {
  return async (): Promise<ProfileLoaderData> => {
    const user = await deps.ensureUser()
    const [profile, progress] = await Promise.all([
      getProfileSummary(deps.userProfileRepo, user.uid),
      deps.progressRepo.getAllProgress(user.uid),
    ])
    const summary = {
      ...profile,
      stats: {
        ...profile.stats,
        lessonsCompleted: progress.filter((item) => item.status === 'completed').length,
      },
    }
    const stats = await getProfileStats(deps, {
      userId: user.uid,
      now: new Date(),
      summary,
      progress,
    })
    return { summary, stats }
  }
}
