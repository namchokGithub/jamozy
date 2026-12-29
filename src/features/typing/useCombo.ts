import { useCallback, useState } from 'react'
import type { LessonSessionState } from '../../domain/korean/lesson-session'
import { createKeyboardFeedback } from './keyboard-feedback'

export interface Combo {
  count: number
  /** Times the combo ended with a finished lesson; each one flashes. */
  breaks: number
}

/** Counts correct keys in a row of lessons; the last key of a lesson ends it. */
export function useCombo() {
  const [combo, setCombo] = useState<Combo>({ count: 0, breaks: 0 })

  /** Call before the key reaches the session. */
  const recordComboKey = useCallback(
    (session: LessonSessionState | null, code: string, shiftKey: boolean) => {
      if (!session) return
      const { expectedKeys, keyIndex } = session.currentSession
      const attempt = createKeyboardFeedback(
        expectedKeys[keyIndex],
        code,
        shiftKey,
        0,
      )
      if (attempt?.outcome !== 'correct') return
      const completesLesson =
        keyIndex + 1 === expectedKeys.length &&
        session.currentIndex + 1 === session.exercises.length
      setCombo(({ count, breaks }) =>
        completesLesson
          ? { count: 0, breaks: breaks + 1 }
          : { count: count + 1, breaks },
      )
    },
    [],
  )
  const resetCombo = useCallback(
    () => setCombo(({ breaks }) => ({ count: 0, breaks })),
    [],
  )
  return { combo, recordComboKey, resetCombo }
}
