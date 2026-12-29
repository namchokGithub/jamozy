import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useFetcher } from 'react-router'
import { useLessonSessionStore } from '../typing/lesson-session-store'
import {
  getLessonProgress,
  getLessonResult,
  type LessonResult,
} from '../../domain/korean/lesson-session'
import FocusModeButton from '../typing/FocusModeButton'
import StageTarget from '../typing/StageTarget'
import { sessionKeystrokes } from '../typing/live-typing-stats'
import TypingKeyboardPanel from '../typing/TypingKeyboardPanel'
import TypingStats from '../typing/TypingStats'
import { useCombo } from '../typing/useCombo'
import type { Lesson } from '../../domain/models/lesson'
import type { CompleteLessonOutcome } from '../../application/complete-lesson-session'
import type { CompleteLessonActionData } from './LessonDetailPage.action'
import { Button } from '../../components/ui/Button'
import type { UserSettings } from '../../domain/models/user-profile'

type KeyboardSettings = Pick<
  UserSettings,
  'showKeyboard' | 'showEnglishKeys' | 'soundEnabled' | 'keyboardSoundPack'
>

export interface LessonCompletion {
  outcome: CompleteLessonOutcome
  result: LessonResult
}

interface LessonTypingSessionProps {
  lesson: Lesson
  onComplete: (completion: LessonCompletion) => void
  keyboardSettings: KeyboardSettings
  onExit?: () => void
}

// After this long without an answer, the save is offered again.
const SLOW_SAVE_MS = 15000

const expectedKeyNow = () => {
  const current = useLessonSessionStore.getState().session?.currentSession
  return current?.expectedKeys[current.keyIndex]
}

export default function LessonTypingSession({
  lesson,
  onComplete,
  keyboardSettings,
  onExit,
}: LessonTypingSessionProps) {
  const { session, start, pressKey, generation, submissionId } =
    useLessonSessionStore()
  const fetcher = useFetcher<CompleteLessonActionData>()
  const submittedPayload = useRef<Record<string, unknown> | null>(null)
  const [slowSave, setSlowSave] = useState(false)
  const { combo, recordComboKey } = useCombo()
  const hasStarted = useRef(false)
  const hasSubmitted = useRef(false)
  const completedResult = useRef<LessonResult | null>(null)
  // useLessonSessionStore is a module-level singleton, so `session`/`generation`
  // may still belong to a previous lesson's mount (possibly already completed)
  // until this mount's own start() call lands. myGenerationRef pins the exact
  // generation this mount created, so the submit effect below only ever acts
  // once the store has caught up to it — a plain "skip the first run" ref
  // flag is not enough here, since React StrictMode's dev-mode double-invoke
  // of effects consumes a one-shot flag on its throwaway pass and falls
  // through to a stale read on the pass that's kept.
  const myGenerationRef = useRef<number | null>(null)

  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    myGenerationRef.current = start(
      lesson.exercises.map((exercise) => ({
        id: exercise.id,
        targetText: exercise.targetText,
      })),
    )
  }, [lesson, start])

  const handleKeyPress = useCallback(
    (code: string, shiftKey: boolean) => {
      recordComboKey(useLessonSessionStore.getState().session, code, shiftKey)
      pressKey(code, shiftKey)
    },
    [pressKey, recordComboKey],
  )

  useEffect(() => {
    if (generation !== myGenerationRef.current) {
      return
    }
    if (
      session?.status === 'completed' &&
      submissionId &&
      !hasSubmitted.current
    ) {
      hasSubmitted.current = true
      const result = getLessonResult(session)
      completedResult.current = result
      submittedPayload.current = {
        submissionId,
        accuracy: result.accuracy,
        speedWpm: result.speedWpm,
        durationSeconds: result.durationSeconds,
        startedAtMs: result.startedAtMs,
        exercisesAttempted: result.exercisesAttempted,
        acceptedKeystrokes: result.acceptedKeystrokes,
        rejectedKeystrokes: result.rejectedKeystrokes,
        exercises: result.exercises,
        ...(result.jamoCounts ? { jamoCounts: result.jamoCounts } : {}),
        mistakes: result.mistakes.map((mistake) => ({
          sourceExerciseId: mistake.sourceExerciseId,
          targetText: mistake.targetText,
        })),
      }
      fetcher.submit(submittedPayload.current as never, {
        method: 'post',
        encType: 'application/json',
      })
    }
  }, [session, generation, submissionId, fetcher])

  useEffect(() => {
    if (
      fetcher.state === 'idle' &&
      fetcher.data &&
      !('error' in fetcher.data) &&
      completedResult.current
    ) {
      onComplete({
        outcome: fetcher.data as CompleteLessonOutcome,
        result: completedResult.current,
      })
    }
  }, [fetcher.state, fetcher.data, onComplete])

  const saving = fetcher.state !== 'idle'
  useEffect(() => {
    if (!saving) return
    const timer = window.setTimeout(() => setSlowSave(true), SLOW_SAVE_MS)
    return () => window.clearTimeout(timer)
  }, [saving])

  const retrySave = () => {
    if (!submittedPayload.current) return
    setSlowSave(false)
    fetcher.submit(submittedPayload.current as never, {
      method: 'post',
      encType: 'application/json',
    })
  }

  if (!session || session.status === 'completed') {
    const saveError =
      !saving && fetcher.data && 'error' in fetcher.data
        ? fetcher.data.error
        : null
    if (saveError || slowSave)
      return (
        <div
          role="alert"
          className="mt-5 rounded-3xl border border-coral-200 bg-coral-50 p-5 text-sm text-coral-700"
        >
          <p>
            {saveError ?? 'Still saving… Check your connection and try again.'}
          </p>
          <Button type="button" className="mt-3" onClick={retrySave}>
            Try again
          </Button>
        </div>
      )
    return <p className="mt-4 text-sm text-subtle">Saving…</p>
  }

  const progress = getLessonProgress(session)
  const nextKey =
    session.currentSession.expectedKeys[session.currentSession.keyIndex]
  const currentExercise = lesson.exercises[session.currentIndex]

  return (
    <div className="mt-4 outline-none" data-typing-area tabIndex={-1}>
      <div className="rounded-3xl bg-card p-3 shadow-card sm:p-4">
        <div className="flex items-center justify-between gap-3">
          {onExit ? (
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-line-hover hover:text-coral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500"
            >
              <X aria-hidden="true" size={13} />
              Exit lesson
            </button>
          ) : (
            <span />
          )}
          <TypingStats
            className="flex-1"
            startedAt={session.startedAt}
            keystrokes={sessionKeystrokes(session)}
            combo={combo}
            position={`${progress.current} / ${progress.total}`}
          />
          <FocusModeButton />
        </div>

        <StageTarget
          session={session.currentSession}
          className="mt-2 pb-2"
          lessonTargets={session.exercises.map(({ targetText }) => targetText)}
        />
      </div>
      <TypingKeyboardPanel
        nextKey={nextKey}
        getExpectedKey={expectedKeyNow}
        onKeyPress={handleKeyPress}
        sound={keyboardSettings}
        showKeyboard={keyboardSettings.showKeyboard}
        showEnglishKeys={keyboardSettings.showEnglishKeys}
        exerciseId={currentExercise?.id}
        hint={currentExercise?.hint}
      />
    </div>
  )
}
