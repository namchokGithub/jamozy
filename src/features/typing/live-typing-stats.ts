import type { LessonSessionState } from '../../domain/korean/lesson-session'

export interface KeystrokeTotals {
  accepted: number
  rejected: number
}

/** Keystrokes of the whole session so far, the current exercise included. */
export function sessionKeystrokes(
  session: LessonSessionState,
): KeystrokeTotals {
  const { completedResults, currentSession } = session
  return {
    accepted: completedResults.reduce(
      (total, entry) => total + entry.correctKeyCount,
      currentSession.keyIndex,
    ),
    rejected: completedResults.reduce(
      (total, entry) => total + entry.mistakes.length,
      currentSession.mistakes.length,
    ),
  }
}

export function liveTypingStats(
  { accepted, rejected }: KeystrokeTotals,
  startedAtMs: number,
  nowMs: number,
): { wpm: number; accuracy: number } {
  const elapsedSeconds = Math.max((nowMs - startedAtMs) / 1000, 1)
  const attempts = accepted + rejected
  return {
    wpm: Math.round(accepted / 5 / (elapsedSeconds / 60)),
    accuracy: attempts === 0 ? 0 : Math.round((accepted / attempts) * 100),
  }
}

export function comboLook(combo: number): { className: string; scale: number } {
  if (combo >= 50)
    return {
      className:
        'border-peach-300 bg-peach-50 text-peach-700 shadow-[0_0_14px_rgba(231,181,57,0.32)]',
      scale: 1.25,
    }
  if (combo >= 20)
    return {
      className:
        'border-rose-200 bg-rose-50 text-rose-500 shadow-[0_0_12px_rgba(224,138,159,0.3)]',
      scale: 1.2,
    }
  if (combo >= 10)
    return {
      className: 'border-coral-200 bg-coral-50 text-coral-500',
      scale: 1.1,
    }
  if (combo >= 5)
    return {
      className: 'border-mint-200 bg-mint-50 text-mint-600',
      scale: 1,
    }
  return {
    className: 'border-lavender-300 bg-lavender-100 text-lavender-600',
    scale: 1,
  }
}
