import { memo, useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Circle, CircleDot } from 'lucide-react'
import {
  homeLessonProgress,
  type HomeLessonRef,
} from '../../domain/home/home-session'
import type { HomeContent, HomeLesson } from '../../domain/models/home-content'
import type { Progress } from '../../domain/models/progress'

interface LessonNavigatorProps {
  units: HomeContent['units']
  progressByLesson: ReadonlyMap<string, Progress>
  /** Exercises done on this device that Progress may not hold yet. */
  localDone: ReadonlyMap<string, Set<string>>
  currentLessonId: string | undefined
  /** The unit whose lessons are listed. */
  openUnitId: string | undefined
  onOpenUnit: (unitId: string) => void
  onSelectLesson: (lesson: HomeLessonRef) => void
}

const lessonLooks = {
  completed: {
    label: 'Completed',
    Icon: Check,
    iconClass: 'text-mint-700',
  },
  inProgress: {
    label: 'In progress',
    Icon: CircleDot,
    iconClass: 'text-rose-700',
  },
  notStarted: {
    label: 'Not started',
    Icon: Circle,
    iconClass: 'text-line-strong',
  },
}

const focusClass =
  'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500'

/**
 * The Home course as one list: units open to their lessons, one at a time.
 * Memoized because its owner renders on every keystroke and this list has a
 * row for each lesson.
 */
export default memo(function LessonNavigator({
  units,
  progressByLesson,
  localDone,
  currentLessonId,
  openUnitId,
  onOpenUnit,
  onSelectLesson,
}: LessonNavigatorProps) {
  const [closedUnitId, setClosedUnitId] = useState<string | null>(null)
  const listRef = useRef<HTMLUListElement>(null)

  // Keeps the lesson being played visible inside the list. It moves only the
  // list's own scroller, never the page.
  useEffect(() => {
    const row = listRef.current?.querySelector('[aria-current="true"]')
    const scroller = listRef.current?.parentElement
    if (!row || !scroller) return
    const rowBox = row.getBoundingClientRect()
    const box = scroller.getBoundingClientRect()
    if (rowBox.top < box.top) scroller.scrollTop -= box.top - rowBox.top
    else if (rowBox.bottom > box.bottom)
      scroller.scrollTop += rowBox.bottom - box.bottom
  }, [currentLessonId])

  const progressOf = (lesson: HomeLesson) =>
    homeLessonProgress(
      lesson,
      progressByLesson.get(lesson.id) ?? null,
      localDone.get(lesson.id),
    )

  return (
    <nav
      aria-label="Lessons"
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <ul ref={listRef} className="space-y-1 p-1">
        {units.map((unit) => {
          const open = unit.id === openUnitId && unit.id !== closedUnitId
          const completed = unit.lessons.filter((lesson) => {
            const { done, total } = progressOf(lesson)
            return total > 0 && done >= total
          }).length
          const holdsCurrent = unit.lessons.some(
            ({ id }) => id === currentLessonId,
          )
          return (
            <li key={unit.id}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => {
                  setClosedUnitId(open ? unit.id : null)
                  if (!open) onOpenUnit(unit.id)
                }}
                className={`flex min-h-11 w-full items-center gap-2 rounded-2xl px-2 py-2 text-left text-sm font-bold transition-colors hover:bg-sand ${focusClass} ${holdsCurrent ? 'text-ink' : 'text-ink-muted'}`}
              >
                <ChevronRight
                  aria-hidden="true"
                  size={16}
                  className={`shrink-0 text-subtle transition-transform ${open ? 'rotate-90' : ''}`}
                />
                <span className="min-w-0 flex-1">{unit.title}</span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-subtle">
                  <span className="sr-only">Completed lessons: </span>
                  {completed}/{unit.lessons.length}
                </span>
              </button>
              {open && (
                <ul className="mt-1 mb-2 space-y-0.5 pl-4">
                  {unit.lessons.map((lesson) => {
                    const { done, total } = progressOf(lesson)
                    const { label, Icon, iconClass } =
                      lessonLooks[
                        total > 0 && done >= total
                          ? 'completed'
                          : done > 0
                            ? 'inProgress'
                            : 'notStarted'
                      ]
                    const current = lesson.id === currentLessonId
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          aria-current={current ? 'true' : undefined}
                          onClick={() =>
                            onSelectLesson({
                              unitId: unit.id,
                              lessonId: lesson.id,
                            })
                          }
                          className={`flex min-h-11 w-full items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-sm transition-colors ${focusClass} ${current ? 'bg-mint-100 font-bold text-mint-900' : 'font-medium text-ink-soft hover:bg-sand'}`}
                        >
                          <Icon
                            aria-hidden="true"
                            size={16}
                            strokeWidth={2.5}
                            className={`shrink-0 ${iconClass}`}
                          />
                          <span className="min-w-0 flex-1">{lesson.title}</span>
                          <span className="sr-only">{label}</span>
                          <span
                            className={`shrink-0 text-xs font-semibold tabular-nums ${current ? 'text-mint-900' : 'text-subtle'}`}
                          >
                            {done} / {total}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
})
