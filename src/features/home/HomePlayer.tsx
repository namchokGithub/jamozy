import { useCallback, useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import type { HomePlayerData } from '../../application/get-home-player'
import {
  homeLessonProgress,
  homeReplayTotals,
  nextHomeLesson,
  resolveHomeResume,
  type HomeLessonRef,
} from '../../domain/home/home-session'
import type { Progress } from '../../domain/models/progress'
import TypingKeyboardPanel from '../typing/TypingKeyboardPanel'
import TypingStage from '../typing/TypingStage'
import TypingStats from '../typing/TypingStats'
import { homeTargetSize } from '../typing/hangul-target-layout'
import { useSnackbar } from '../../components/ui/SnackbarProvider'
import { useHomePlayerStore } from './home-player-store'
import { useHomeServices } from './home-services'
import { prefetchHangulTargets } from '../typing/prefetch-hangul-targets'
import { sessionKeystrokes } from '../typing/live-typing-stats'
import { useCombo } from '../typing/useCombo'
import {
  useResolvedSoundSettings,
  type SoundSettings,
} from '../typing/useResolvedSoundSettings'

interface HomePlayerProps {
  data: HomePlayerData
  // Live Progress read in the background; null keeps the cached Progress.
  liveProgress: Promise<Progress[] | null>
  settings: SoundSettings | Promise<SoundSettings>
  random?: () => number
}

// Lesson cards: Mint marks a finished lesson, Coral one under way.
const lessonCardLooks = {
  completed: {
    label: 'Completed',
    border: 'border-mint-200',
    bar: 'bg-mint-500',
    chip: 'bg-mint-100 text-mint-700',
  },
  inProgress: {
    label: 'In progress',
    border: 'border-line',
    bar: 'bg-rose-400',
    chip: 'bg-rose-50 text-rose-700',
  },
  notStarted: {
    label: 'Not started',
    border: 'border-line',
    bar: 'bg-line-strong',
    chip: 'bg-sand text-subtle',
  },
}

const toProgressMap = (progress: Progress[]) =>
  new Map(progress.map((entry) => [entry.lessonId, entry]))

const expectedKeyNow = () => {
  const current = useHomePlayerStore.getState().session?.currentSession
  return current?.expectedKeys[current.keyIndex]
}

// Plays the static Home course (DEC-043). The player owns its session from
// mount on: later loader data never restarts it (DEC-042), and every write
// goes to the background outbox through HomeServices.
export default function HomePlayer({
  data,
  liveProgress,
  settings,
  random,
}: HomePlayerProps) {
  const services = useHomeServices()
  const {
    unitId,
    lesson,
    exercises,
    session,
    selectedUnitId,
    generation,
    startLesson,
    pressKey,
    selectUnit,
  } = useHomePlayerStore()
  const { showSuccess } = useSnackbar()
  // A session left in the store by an earlier visit is not shown; this
  // mount shows only the lesson it opens.
  const [mountGeneration] = useState(
    () => useHomePlayerStore.getState().generation,
  )
  const opened = generation > mountGeneration
  const soundSettings = useResolvedSoundSettings(settings)
  const [{ content, initialProgress, initialPending, resume }] = useState(
    () => ({
      content: data.content,
      initialProgress: toProgressMap(data.progress),
      initialPending: new Map(
        Object.entries(data.pendingExerciseIds).map(([lessonId, ids]) => [
          lessonId,
          new Set(ids),
        ]),
      ),
      resume: data.resume,
    }),
  )
  const [progressByLesson, setProgressByLesson] = useState(initialProgress)
  // Exercises completed on this device that the outbox may not have written.
  const [localDone, setLocalDone] = useState(initialPending)
  const { combo, recordComboKey, resetCombo } = useCombo()

  useEffect(() => {
    let active = true
    void liveProgress.then((progress) => {
      if (active && progress) setProgressByLesson(toProgressMap(progress))
    })
    return () => {
      active = false
    }
  }, [liveProgress])

  const lessonById = useCallback(
    (lessonId: string) =>
      content.units
        .flatMap(({ lessons }) => lessons)
        .find(({ id }) => id === lessonId) ?? null,
    [content],
  )

  const isCompleted = useCallback(
    (lessonId: string) => {
      const target = lessonById(lessonId)
      if (!target) return false
      const { done, total } = homeLessonProgress(
        target,
        progressByLesson.get(lessonId) ?? null,
        localDone.get(lessonId),
      )
      return done === total
    },
    [lessonById, localDone, progressByLesson],
  )

  const open = useCallback(
    (ref: HomeLessonRef) => {
      const target = lessonById(ref.lessonId)
      if (!target) return
      startLesson(ref.unitId, target, {
        isReplay: isCompleted(ref.lessonId),
        random,
      })
      services.saveResume(ref)
      // Warm the typing renderer for the lesson that follows this one.
      const following =
        nextHomeLesson(content.units, ref.lessonId) ??
        resolveHomeResume(content.units, null)
      const followingLesson = following && lessonById(following.lessonId)
      if (followingLesson)
        prefetchHangulTargets(
          followingLesson.exercises.map(({ targetText }) => targetText),
        )
    },
    [content, isCompleted, lessonById, random, services, startLesson],
  )

  useEffect(() => {
    const target = resolveHomeResume(content.units, resume)
    if (target) open(target)
    // Opens once on mount; later data must not restart the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleKeyPress = useCallback(
    (code: string, shiftKey: boolean) => {
      const current = useHomePlayerStore.getState()
      recordComboKey(current.session, code, shiftKey)
      const { result, finished } = pressKey(code, shiftKey)
      if (!result || !current.lesson) return
      const played = current.lesson
      services.recordExercise({ lesson: played, result })
      setLocalDone((previous) => {
        const next = new Map(previous)
        next.set(
          played.id,
          new Set([...(previous.get(played.id) ?? []), result.exerciseId]),
        )
        return next
      })
      if (!finished) return
      const finishedSession = useHomePlayerStore.getState().session
      if (current.isReplay && finishedSession)
        services.recordReplay({
          lessonId: played.id,
          lessonType: played.type,
          totals: homeReplayTotals(finishedSession),
          difficulties: played.exercises.map(({ difficulty }) => difficulty),
        })
      // After the last lesson, Home loops back to the first one.
      const next = nextHomeLesson(content.units, played.id)
      const target = next ?? resolveHomeResume(content.units, null)
      if (!target) return
      open(target)
      const title = lessonById(target.lessonId)?.title ?? ''
      showSuccess(
        next
          ? `Lesson complete · Next: ${title}`
          : `Home course complete · Starting again: ${title}`,
      )
    },
    [
      content,
      lessonById,
      open,
      pressKey,
      recordComboKey,
      services,
      showSuccess,
    ],
  )

  const visibleUnitId = opened
    ? (selectedUnitId ?? unitId ?? content.units[0]?.id)
    : resolveHomeResume(content.units, resume)?.unitId
  const visibleUnit =
    content.units.find(({ id }) => id === visibleUnitId) ?? content.units[0]
  const active = opened && session ? exercises[session.currentIndex] : undefined
  const hasLessons = content.units.some(({ lessons }) => lessons.length > 0)
  const nextKey =
    session?.currentSession.expectedKeys[session.currentSession.keyIndex]
  const meaning = active
    ? [active.meaningTh, active.meaningEn].filter(Boolean).join(' : ')
    : ''

  return (
    <section
      className="mt-5 rounded-3xl border border-lavender-300 bg-card p-3 shadow-panel sm:p-7 select-none!"
      aria-labelledby="home-player-heading"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-lavender-600">
            TYPE, ONE STEP AT A TIME
          </p>
          <h2
            id="home-player-heading"
            className="mt-1 text-2xl font-bold tracking-tight text-ink"
          >
            {content.course.title}
          </h2>
        </div>
      </div>

      {active && session && lesson ? (
        <div className="mt-1 outline-none" data-typing-area tabIndex={-1}>
          <TypingStage
            session={session.currentSession}
            stats={
              <TypingStats
                className="min-h-5"
                startedAt={session.startedAt}
                keystrokes={sessionKeystrokes(session)}
                combo={combo}
                position={`${Math.min(session.currentIndex + 1, exercises.length)} / ${exercises.length}`}
              />
            }
            meaning={meaning}
            romanization={active.romanization}
            targetClassName="mt-3 text-6xl font-bold tracking-wide sm:text-7xl"
            targetSize={homeTargetSize(session.currentSession.targetText)}
          />
          <TypingKeyboardPanel
            nextKey={nextKey}
            getExpectedKey={expectedKeyNow}
            onKeyPress={handleKeyPress}
            sound={soundSettings}
            exerciseId={active.id}
            hint={active.hint}
          />
        </div>
      ) : opened || !hasLessons ? (
        <div className="mt-4 rounded-3xl border border-dashed border-line-strong bg-surface/60 p-6 text-center text-sm text-muted">
          Pick a lesson above to start.
        </div>
      ) : null}

      <nav
        className="mt-5 flex max-w-full gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible"
        aria-label="Choose unit"
      >
        {content.units.map((unit) => (
          <button
            key={unit.id}
            type="button"
            aria-pressed={unit.id === visibleUnit?.id}
            onClick={() => selectUnit(unit.id)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition sm:shrink sm:whitespace-normal ${unit.id === visibleUnit?.id ? 'border-lavender-500 bg-lavender-200 text-lavender-700' : 'border-line-soft bg-transparent text-subtle hover:border-lavender-400 hover:text-muted'}`}
          >
            {unit.title}
          </button>
        ))}
      </nav>

      {visibleUnit && (
        <div className="mt-5 border-t border-line-soft pt-5">
          <h3 className="text-xl font-bold tracking-tight text-ink">
            {visibleUnit.title}
          </h3>
          {visibleUnit.description && (
            <p className="mt-1 text-sm text-muted">{visibleUnit.description}</p>
          )}
          <nav
            className="-mx-1 mt-4 flex gap-3 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] sm:overflow-visible sm:px-0 sm:pb-0"
            aria-label={`Lessons in ${visibleUnit.title}`}
          >
            {visibleUnit.lessons.map((entry, index) => {
              const { done, total } = homeLessonProgress(
                entry,
                progressByLesson.get(entry.id) ?? null,
                localDone.get(entry.id),
              )
              const current = opened && entry.id === lesson?.id
              const status =
                done >= total && total > 0
                  ? 'completed'
                  : done > 0
                    ? 'inProgress'
                    : 'notStarted'
              const look = lessonCardLooks[status]
              return (
                <button
                  key={entry.id}
                  type="button"
                  aria-current={current ? 'true' : undefined}
                  onClick={() => {
                    resetCombo()
                    open({ unitId: visibleUnit.id, lessonId: entry.id })
                  }}
                  className={`flex w-44 shrink-0 flex-col rounded-3xl border bg-card p-4 text-left shadow-card transition hover:-translate-y-0.5 sm:w-auto ${current ? 'border-rose-400 ring-1 ring-rose-400' : look.border}`}
                >
                  <span className="w-fit rounded-lg bg-lavender-100 px-2 py-1 text-xs font-bold text-lavender-600">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="mt-3 text-base font-bold text-ink">
                    {entry.title}
                  </span>
                  <span className="mt-3 flex items-center gap-2">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand">
                      <span
                        className={`block h-full rounded-full ${look.bar}`}
                        style={{
                          width: `${total === 0 ? 0 : (done / total) * 100}%`,
                        }}
                      />
                    </span>
                    <span className="text-xs font-semibold text-muted">
                      {done} / {total}
                    </span>
                  </span>
                  <span
                    className={`mt-3 flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${look.chip}`}
                  >
                    {status === 'completed' && (
                      <Check aria-hidden="true" size={12} />
                    )}
                    {look.label}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>
      )}
    </section>
  )
}
