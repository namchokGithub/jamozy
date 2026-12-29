import { useEffect, useRef, useState } from 'react'
import { useFetcher } from 'react-router'
import { useLessonSessionStore } from '../typing/lesson-session-store'
import {
  getLessonProgress,
  getLessonResult,
} from '../../domain/korean/lesson-session'
import {
  reviewSessionBody,
  type CompletedTypingSession,
} from './review-session-body'
import FocusModeButton from '../typing/FocusModeButton'
import StageTarget from '../typing/StageTarget'
import TypingKeyboardPanel from '../typing/TypingKeyboardPanel'
import { Button } from '../../components/ui/Button'
import type { UserSettings } from '../../domain/models/user-profile'

type KeyboardSettings = Pick<
  UserSettings,
  'showKeyboard' | 'showEnglishKeys' | 'soundEnabled' | 'keyboardSoundPack'
>

const defaultKeyboardSettings: KeyboardSettings = {
  showKeyboard: true,
  showEnglishKeys: true,
  soundEnabled: false,
  keyboardSoundPack: 'turquoise',
}

interface ReviewTypingSessionProps<Outcome> {
  exercises: Array<{ id: string; targetText: string }>
  onComplete: (outcome: Outcome, completed: CompletedTypingSession) => void
  keyboardSettings?: KeyboardSettings
  // Builds the action's JSON body; Review's shape by default.
  buildBody?: (completed: CompletedTypingSession) => Record<string, unknown>
}

const expectedKeyNow = () => {
  const current = useLessonSessionStore.getState().session?.currentSession
  return current?.expectedKeys[current.keyIndex]
}

// Shared by Review and Weak Jamo practice (DEC-051).
export default function ReviewTypingSession<Outcome extends object>({
  exercises,
  onComplete,
  keyboardSettings = defaultKeyboardSettings,
  buildBody = reviewSessionBody,
}: ReviewTypingSessionProps<Outcome>) {
  const { session, start, pressKey, generation, submissionId } =
    useLessonSessionStore()
  const fetcher = useFetcher<Outcome | { error: string }>()
  const completedRef = useRef<CompletedTypingSession | null>(null)
  const [body, setBody] = useState<Record<string, unknown> | null>(null)
  const hasStarted = useRef(false)
  const hasSubmitted = useRef(false)
  // See LessonTypingSession.tsx / DEC-018 for why this needs to be a
  // generation match rather than a one-shot ref flag: useLessonSessionStore
  // is a module-level singleton shared with the lesson-typing flow too, and
  // React StrictMode's dev-mode double-invoke of mount effects defeats a
  // one-shot guard.
  const myGenerationRef = useRef<number | null>(null)

  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    myGenerationRef.current = start(
      exercises.map(({ id, targetText }) => ({ id, targetText })),
    )
  }, [exercises, start])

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
      const completed = {
        submissionId,
        metrics: getLessonResult(session),
        results: session.completedResults,
      }
      completedRef.current = completed
      const nextBody = buildBody(completed)
      setBody(nextBody)
      fetcher.submit(nextBody as never, {
        method: 'post',
        encType: 'application/json',
      })
    }
  }, [session, generation, submissionId, fetcher, buildBody])

  const saveError =
    fetcher.state === 'idle' && fetcher.data && 'error' in fetcher.data
      ? fetcher.data.error
      : null

  useEffect(() => {
    if (
      fetcher.state === 'idle' &&
      fetcher.data &&
      !('error' in fetcher.data) &&
      completedRef.current
    ) {
      onComplete(fetcher.data as Outcome, completedRef.current)
    }
  }, [fetcher.state, fetcher.data, onComplete])

  if (saveError && body) {
    // The same body keeps the submission id, so the retry cannot count twice.
    return (
      <div className="mt-4">
        <p className="text-sm text-coral-600">{saveError}</p>
        <Button
          type="button"
          className="mt-3"
          onClick={() =>
            fetcher.submit(body as never, {
              method: 'post',
              encType: 'application/json',
            })
          }
        >
          Try again
        </Button>
      </div>
    )
  }

  if (!session || session.status === 'completed') {
    return <p className="mt-4 text-sm text-subtle">Saving…</p>
  }

  const progress = getLessonProgress(session)
  const nextKey =
    session.currentSession.expectedKeys[session.currentSession.keyIndex]

  return (
    <div className="mt-4 outline-none" data-typing-area tabIndex={-1}>
      <div className="rounded-3xl bg-card p-3 shadow-card sm:p-4">
        <div className="flex min-h-8 items-center justify-between gap-3">
          <p className="text-sm font-semibold text-coral-600">
            {progress.current} / {progress.total}
          </p>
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
        onKeyPress={pressKey}
        sound={keyboardSettings}
        showKeyboard={keyboardSettings.showKeyboard}
        showEnglishKeys={keyboardSettings.showEnglishKeys}
      />
    </div>
  )
}
