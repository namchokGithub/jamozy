import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useFetcher } from 'react-router'
import type {
  OnePageLearningPath,
  OnePageQueueExercise,
} from '../../application/get-one-page-learning-path'
import type { ExerciseResult } from '../../domain/korean/lesson-session'
import type { CourseListLoaderData } from '../course/CourseListPage.loader'
import TypingKeyboardPanel from '../typing/TypingKeyboardPanel'
import TypingStage from '../typing/TypingStage'
import TypingStats from '../typing/TypingStats'
import { useOnePagePlayerStore } from './one-page-player-store'
import {
  useResolvedSoundSettings,
  type SoundSettings,
} from '../typing/useResolvedSoundSettings'

interface OnePageLearningPlayerProps {
  learningPath: OnePageLearningPath
  settings: SoundSettings | Promise<SoundSettings>
}

type PendingCheckpoint =
  | {
      intent: 'one-page-exercise-completed'
      courseId: string
      lessonId: string
      result: ExerciseResult
    }
  | { intent: 'one-page-retry-completion'; courseId: string; lessonId: string }

// Refill the play queue once this many words, including the current one,
// remain (DEC-042).
const REFILL_THRESHOLD = 3

const expectedKeyNow = () => {
  const current = useOnePagePlayerStore.getState().session?.currentSession
  return current?.expectedKeys[current.keyIndex]
}

export default function OnePageLearningPlayer({
  learningPath,
  settings,
}: OnePageLearningPlayerProps) {
  const {
    entries,
    session,
    completedCount,
    exhausted,
    acceptedKeystrokes: completedAcceptedKeystrokes,
    rejectedKeystrokes: completedRejectedKeystrokes,
    start,
    append,
    pressKey,
  } = useOnePagePlayerStore()
  const soundSettings = useResolvedSoundSettings(settings)
  const fetcher = useFetcher<{ onePageCheckpointed?: boolean }>()
  const refill = useFetcher<CourseListLoaderData>()
  // The player owns its queue from mount on; later loader data for the same
  // course (revalidation) never restarts it. The parent keys the player by
  // course, so a course change mounts a fresh player.
  const [initialPath] = useState(learningPath)
  const courseId = initialPath.selectedCourseId
  const pendingCheckpoints = useRef<PendingCheckpoint[]>([])
  const activeCheckpoint = useRef<PendingCheckpoint | null>(null)
  const completedCheckpointData = useRef(fetcher.data)
  const retryQueued = useRef(false)
  const requestedTail = useRef<OnePageQueueExercise | null>(null)
  const handledRefill = useRef(refill.data)
  const [checkpointVersion, setCheckpointVersion] = useState(0)

  useEffect(() => {
    start(initialPath.queue)
    // A lesson whose completion failed earlier is retried in the background.
    if (initialPath.pendingLessonId && courseId && !retryQueued.current) {
      retryQueued.current = true
      pendingCheckpoints.current.push({
        intent: 'one-page-retry-completion',
        courseId,
        lessonId: initialPath.pendingLessonId,
      })
      setCheckpointVersion((version) => version + 1)
    }
  }, [courseId, initialPath, start])

  const handleKeyPress = useCallback(
    (code: string, shiftKey: boolean) => {
      const completed = pressKey(code, shiftKey)
      if (!completed || !courseId) return
      pendingCheckpoints.current.push({
        intent: 'one-page-exercise-completed',
        courseId,
        lessonId: completed.entry.lesson.id,
        result: completed.result,
      })
      setCheckpointVersion((version) => version + 1)
    },
    [courseId, pressKey],
  )

  useEffect(() => {
    if (
      fetcher.state !== 'idle' ||
      !activeCheckpoint.current ||
      fetcher.data === completedCheckpointData.current
    )
      return
    completedCheckpointData.current = fetcher.data
    activeCheckpoint.current = null
    setCheckpointVersion((version) => version + 1)
  }, [fetcher.data, fetcher.state])

  useEffect(() => {
    if (fetcher.state !== 'idle' || activeCheckpoint.current) return
    const nextCheckpoint = pendingCheckpoints.current.shift()
    if (!nextCheckpoint) return
    activeCheckpoint.current = nextCheckpoint
    fetcher.submit(JSON.stringify(nextCheckpoint), {
      method: 'post',
      encType: 'application/json',
      defaultShouldRevalidate: false,
    })
  }, [checkpointVersion, fetcher, fetcher.state])

  const tail = entries.at(-1) ?? null
  useEffect(() => {
    if (
      exhausted ||
      !courseId ||
      !tail ||
      entries.length > REFILL_THRESHOLD ||
      refill.state !== 'idle' ||
      requestedTail.current === tail
    )
      return
    requestedTail.current = tail
    const params = new URLSearchParams({
      course: courseId,
      afterLesson: tail.lesson.id,
      afterExercise: tail.exercise.id,
    })
    refill.load(`/?${params}`)
  }, [courseId, entries.length, exhausted, refill, refill.state, tail])

  useEffect(() => {
    if (
      refill.state !== 'idle' ||
      !refill.data ||
      refill.data === handledRefill.current
    )
      return
    handledRefill.current = refill.data
    const requestedFor = requestedTail.current
    void refill.data.onePageLearningPath.then((path) => {
      // Each request is made for a specific tail entry; a response for an
      // older tail would duplicate words, so it is dropped.
      if (useOnePagePlayerStore.getState().entries.at(-1) !== requestedFor)
        return
      append(path?.selectedCourseId === courseId ? path.queue : [])
    })
  }, [append, courseId, refill.data, refill.state])

  if (initialPath.courses.length === 0) return null
  const active = entries[session?.currentIndex ?? 0]
  const finished = !session || (session.status === 'completed' && exhausted)
  const nextKey =
    session?.currentSession.expectedKeys[session.currentSession.keyIndex]
  const meaning = [active?.exercise.meaningTh, active?.exercise.meaningEn]
    .filter((value): value is string => Boolean(value?.trim()))
    .join(' : ')

  return (
    <section
      className="mt-2 rounded-3xl border border-lavender-300 bg-card p-5 shadow-panel select-none! sm:p-7"
      aria-labelledby="one-page-player-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-lavender-600">
            TYPE, ONE STEP AT A TIME
          </p>
          <h2
            id="one-page-player-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-ink"
          >
            Your practice room
          </h2>
        </div>
        <p className="rounded-full bg-lavender-100 px-3 py-1.5 text-sm font-semibold text-lavender-600">
          {completedCount} typed
        </p>
      </div>

      <nav className="mt-5 flex flex-wrap gap-2" aria-label="Choose course">
        {learningPath.courses.map((course) => (
          <Link
            key={course.id}
            to={`/?course=${encodeURIComponent(course.id)}`}
            className={`rounded-full border px-3 py-2 text-sm font-semibold transition ${course.id === courseId ? 'border-lavender-500 bg-lavender-200 text-lavender-700' : 'border-line bg-surface text-muted hover:border-lavender-400'}`}
          >
            {course.title}
          </Link>
        ))}
      </nav>

      {active && session && !finished ? (
        <div className="mt-4 outline-none" data-typing-area tabIndex={-1}>
          <p className="text-sm font-semibold text-coral-600">
            {active.lesson.title}
          </p>
          <TypingStage
            session={session.currentSession}
            stats={
              <TypingStats
                className="min-h-5"
                startedAt={session.startedAt}
                keystrokes={{
                  accepted:
                    completedAcceptedKeystrokes +
                    session.currentSession.keyIndex,
                  rejected:
                    completedRejectedKeystrokes +
                    session.currentSession.mistakes.length,
                }}
              />
            }
            meaning={meaning}
            romanization={active.exercise.romanization}
            targetClassName="mt-1 origin-center scale-120 text-4xl font-bold tracking-wide sm:text-5xl"
          />
          <TypingKeyboardPanel
            nextKey={nextKey}
            getExpectedKey={expectedKeyNow}
            onKeyPress={handleKeyPress}
            sound={soundSettings}
            exerciseId={active.exercise.id}
            hint={active.exercise.hint}
          />
        </div>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-line-strong bg-surface/60 p-6 text-center text-sm text-muted">
          This course is complete. Choose another course or revisit a lesson
          below.
        </div>
      )}
    </section>
  )
}
