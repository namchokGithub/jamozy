import { z } from 'zod'
import type { LegacyBaseline, SessionAggregate } from './session-aggregate'
import type { PlayerStats } from './player-stats'

export const keyboardSoundPacks = ['turquoise', 'mxblack', 'mxblue'] as const
export type KeyboardSoundPack = (typeof keyboardSoundPacks)[number]

export interface UserSettings {
  soundEnabled: boolean
  keyboardSoundPack: KeyboardSoundPack
  showKeyboard: boolean
  showEnglishKeys: boolean
  keyboardOpacity: number
  romanizationEnabled: boolean
  meaningLanguage: 'th' | 'en' | 'both'
  // `system` follows the device's light or dark preference.
  theme: 'light' | 'dark' | 'system'
}

export interface UserStats {
  lessonsCompleted: number
  wordsPracticed: number
  averageAccuracy: number
  bestAccuracy: number
  averageSpeedWpm: number
  totalTypingTimeSeconds: number
}

export interface UserProfile {
  id: string
  displayName?: string
  exp: number
  settings: UserSettings
  stats: UserStats
  createdAt: Date
  updatedAt?: Date
  legacyBaseline?: LegacyBaseline
  sessionAggregate?: SessionAggregate
  timezone?: string
  playerStats?: PlayerStats
  progression?: ProgressionState
}

export interface ProgressionState {
  currentExp: number
  totalExpEarned: number
  highestLevel: number
  rebirthCount: number
  perkPointsEarned: number
}

/** Where a learner stands: EXP earned in the current rebirth cycle. */
export type CyclePosition = Pick<
  ProgressionState,
  'currentExp' | 'rebirthCount'
>

/**
 * The later of two positions of one learner. EXP only grows within a cycle
 * and a rebirth starts the next one, so arrival order does not matter.
 */
export function laterCyclePosition(
  a: CyclePosition,
  b: CyclePosition,
): CyclePosition {
  if (a.rebirthCount !== b.rebirthCount)
    return a.rebirthCount > b.rebirthCount ? a : b
  return a.currentExp >= b.currentExp ? a : b
}

export interface LevelProgress {
  level: number
  expIntoLevel: number
  expToNextLevel: number
}

// EXP needed to go from `level` to `level + 1` in the current rebirth cycle
// (DEC-048). The soft cap triples from Level 100 and every ten levels after.
export function expRequiredForNextLevel(
  level: number,
  rebirthCount = 0,
): number {
  const baseExp = 50 * level ** 1.2
  const rebirthMultiplier = 1 + 0.15 * rebirthCount
  const softCapMultiplier =
    level < 100 ? 1 : 3 ** (Math.floor((level - 100) / 10) + 1)
  return Math.round(baseExp * rebirthMultiplier * softCapMultiplier)
}

export function levelProgress(exp: number, rebirthCount = 0): LevelProgress {
  let remaining = Number.isFinite(exp) ? Math.max(0, exp) : 0
  let level = 1
  let required = expRequiredForNextLevel(level, rebirthCount)
  while (remaining >= required) {
    remaining -= required
    level += 1
    required = expRequiredForNextLevel(level, rebirthCount)
  }
  return { level, expIntoLevel: remaining, expToNextLevel: required }
}

export function levelFromExp(exp: number, rebirthCount = 0): number {
  return levelProgress(exp, rebirthCount).level
}

const safeExp = (value: number) =>
  Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0

export function progressionOf(
  profile: Pick<UserProfile, 'exp' | 'sessionAggregate' | 'progression'>,
): ProgressionState {
  if (profile.progression) return profile.progression
  const exp = safeExp(profile.exp) + safeExp(profile.sessionAggregate?.exp ?? 0)
  return {
    currentExp: exp,
    totalExpEarned: exp,
    highestLevel: levelFromExp(exp),
    rebirthCount: 0,
    perkPointsEarned: 0,
  }
}

export function awardProgressionExp(
  state: ProgressionState,
  amount: number,
): ProgressionState {
  const awarded = safeExp(amount)
  const currentExp = state.currentExp + awarded
  return {
    ...state,
    currentExp,
    totalExpEarned: state.totalExpEarned + awarded,
    highestLevel: Math.max(
      state.highestLevel,
      levelFromExp(currentExp, state.rebirthCount),
    ),
  }
}

// Legacy profile EXP plus EXP recorded through session submissions.
export function totalExp(
  profile: Pick<UserProfile, 'exp' | 'sessionAggregate'>,
): number {
  return profile.exp + (profile.sessionAggregate?.exp ?? 0)
}

export function defaultUserProfile(
  userId: string,
  now: Date,
  displayName = 'Guest',
): UserProfile {
  return {
    id: userId,
    displayName,
    exp: 0,
    settings: {
      soundEnabled: true,
      keyboardSoundPack: 'turquoise',
      showKeyboard: true,
      showEnglishKeys: true,
      keyboardOpacity: 0.7,
      romanizationEnabled: true,
      meaningLanguage: 'both',
      theme: 'light',
    },
    stats: {
      lessonsCompleted: 0,
      wordsPracticed: 0,
      averageAccuracy: 0,
      bestAccuracy: 0,
      averageSpeedWpm: 0,
      totalTypingTimeSeconds: 0,
    },
    createdAt: now,
    updatedAt: now,
    progression: {
      currentExp: 0,
      totalExpEarned: 0,
      highestLevel: 1,
      rebirthCount: 0,
      perkPointsEarned: 0,
    },
  }
}

export const userSettingsSchema = z.object({
  soundEnabled: z.boolean(),
  keyboardSoundPack: z.enum(keyboardSoundPacks),
  showKeyboard: z.boolean(),
  showEnglishKeys: z.boolean(),
  keyboardOpacity: z.number().min(0).max(1),
  romanizationEnabled: z.boolean(),
  meaningLanguage: z.enum(['th', 'en', 'both']),
  theme: z.enum(['light', 'dark', 'system']),
})

export function normalizeUserSettings(
  settings: Omit<UserSettings, 'keyboardSoundPack'> &
    Partial<Pick<UserSettings, 'keyboardSoundPack'>>,
): UserSettings {
  return {
    ...settings,
    keyboardSoundPack: settings.keyboardSoundPack ?? 'turquoise',
  }
}
