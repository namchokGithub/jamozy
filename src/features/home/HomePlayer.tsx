import { useCallback, useEffect, useRef, useState } from 'react'
import { ListTree, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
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
import { useSnackbar } from '../../components/ui/SnackbarProvider'
import { useHomePlayerStore } from './home-player-store'
import { useHomeServices } from './home-services'
import { prefetchHangulTargets } from '../typing/prefetch-hangul-targets'
import { sessionKeystrokes } from '../typing/live-typing-stats'
import { useCombo } from '../typing/useCombo'
import {
  updateWorkspacePreferences,
  useWorkspacePreferences,
} from '../typing/workspace-preferences'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import LessonNavigator from './LessonNavigator'
import { useIsDesktop } from './useIsDesktop'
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
  const isDesktop = useIsDesktop()
  const { sidebarOpen, focusMode } = useWorkspacePreferences()
  const [pickerOpen, setPickerOpen] = useState(false)
  // The toggle moves between the list and the stage, so focus follows it.
  const listToggleRef = useRef<HTMLButtonElement>(null)
  const listToggled = useRef(false)
  useEffect(() => {
    if (!listToggled.current) return
    listToggled.current = false
    listToggleRef.current?.focus({ preventScroll: true })
  }, [sidebarOpen])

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

  const chooseLesson = useCallback(
    (ref: HomeLessonRef) => {
      resetCombo()
      setPickerOpen(false)
      open(ref)
    },
    [open, resetCombo],
  )

  const visibleUnitId = opened
    ? (selectedUnitId ?? unitId ?? content.units[0]?.id)
    : resolveHomeResume(content.units, resume)?.unitId
  const active = opened && session ? exercises[session.currentIndex] : undefined
  // Focus Mode applies only while something is being typed.
  const focused = focusMode && active !== undefined
  const hasLessons = content.units.some(({ lessons }) => lessons.length > 0)
  const nextKey =
    session?.currentSession.expectedKeys[session.currentSession.keyIndex]
  const meaning = active
    ? [active.meaningTh, active.meaningEn].filter(Boolean).join(' : ')
    : ''

  const allLessons = content.units.flatMap(({ lessons }) => lessons)
  const completedLessons = allLessons.filter(({ id }) => isCompleted(id)).length
  const playingUnit = content.units.find(({ id }) => id === unitId)
  const lessonLabel =
    opened && lesson
      ? [playingUnit?.title, lesson.title].filter(Boolean).join(' · ')
      : 'Choose a lesson'
  const listToggle = (
    <button
      ref={listToggleRef}
      type="button"
      aria-label={sidebarOpen ? 'Hide lesson list' : 'Show lesson list'}
      aria-expanded={sidebarOpen}
      onClick={() => {
        listToggled.current = true
        updateWorkspacePreferences({ sidebarOpen: !sidebarOpen })
      }}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-ink-muted transition-colors hover:bg-sand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500"
    >
      {sidebarOpen ? (
        <PanelLeftClose aria-hidden="true" size={18} />
      ) : (
        <PanelLeftOpen aria-hidden="true" size={18} />
      )}
    </button>
  )
  const showSidebar = isDesktop && sidebarOpen && hasLessons && !focused
  const navigator = (
    <LessonNavigator
      units={content.units}
      progressByLesson={progressByLesson}
      localDone={localDone}
      currentLessonId={opened ? lesson?.id : undefined}
      openUnitId={visibleUnitId}
      onOpenUnit={selectUnit}
      onSelectLesson={chooseLesson}
    />
  )

  return (
    <section
      className={`mt-4 grid gap-4 select-none! ${showSidebar ? 'lg:grid-cols-[17rem_minmax(0,1fr)]' : ''}`}
      aria-labelledby="home-player-heading"
    >
      <h2 id="home-player-heading" className="sr-only">
        {content.course.title}
      </h2>

      {showSidebar && (
        // The list fills the height of the practice area and scrolls inside
        // it, so a long course never pushes the keyboard down.
        <aside aria-label="Course" className="relative min-h-96">
          <div className="absolute inset-0 flex flex-col rounded-3xl bg-card p-2 shadow-card">
            <div className="flex items-center gap-2 py-1 pl-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold text-ink">
                  {content.course.title}
                </p>
                <p className="text-xs font-medium tabular-nums text-subtle">
                  {completedLessons} of {allLessons.length} lessons
                </p>
              </div>
              {listToggle}
            </div>
            {navigator}
          </div>
        </aside>
      )}

      <div className="min-w-0">
        {!isDesktop && hasLessons && !focused && (
          <>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setPickerOpen(true)}
              className="mb-3 flex min-h-11 w-full items-center gap-2.5 rounded-2xl bg-card px-4 py-2 text-left text-sm font-bold text-ink shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500"
            >
              <ListTree
                aria-hidden="true"
                size={17}
                className="shrink-0 text-lavender-600"
              />
              <span className="min-w-0 flex-1 truncate">{lessonLabel}</span>
              <span className="shrink-0 text-xs font-semibold text-subtle">
                Change
              </span>
            </button>
            <Modal
              open={pickerOpen}
              title="Choose a lesson"
              placement="bottom"
              onClose={() => setPickerOpen(false)}
            >
              <div className="mt-3 flex max-h-[65dvh] flex-col">
                {navigator}
              </div>
            </Modal>
          </>
        )}

        {active && session && lesson ? (
          <div className="outline-none" data-typing-area tabIndex={-1}>
            <TypingStage
              title={isDesktop ? lessonLabel : undefined}
              leading={
                isDesktop && !sidebarOpen && !focused ? listToggle : undefined
              }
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
              lessonTargets={exercises.map(({ targetText }) => targetText)}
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
        ) : !hasLessons ? (
          <EmptyState>
            <p>New lessons are on their way.</p>
          </EmptyState>
        ) : opened ? (
          <div className="rounded-3xl bg-card p-6 text-center text-sm text-muted shadow-card">
            Pick a lesson to start.
          </div>
        ) : null}
      </div>
    </section>
  )
}
