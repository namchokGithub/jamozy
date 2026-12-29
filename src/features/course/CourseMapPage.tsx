import { useState } from 'react'
import {
  ArrowRight,
  Check,
  ChevronDown,
  LockKeyhole,
  Sparkles,
} from 'lucide-react'
import { Link, useLoaderData } from 'react-router'
import type { CourseMapLoaderData } from './CourseMapPage.loader'
import type { CourseMapUnit } from '../../application/get-course'
import type { LessonProgressStatus } from '../../domain/models/progress'
import { AppHeader } from '../../components/ui/AppHeader'
import { PageHeading } from '../../components/ui/PageHeading'
import { PageSurface } from '../../components/ui/PageSurface'

const statusLooks = {
  completed: {
    label: 'Completed',
    Icon: Check,
    className: 'bg-mint-100 text-mint-700',
  },
  unlocked: {
    label: 'Unlocked',
    Icon: Sparkles,
    className: 'bg-peach-100 text-peach-700',
  },
  locked: {
    label: 'Locked',
    Icon: LockKeyhole,
    className: 'bg-lavender-100 text-lavender-600',
  },
}

function StatusPill({ status }: { status: LessonProgressStatus | undefined }) {
  const { label, Icon, className } = statusLooks[status ?? 'locked']
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${className}`}
    >
      <Icon aria-hidden="true" size={13} />
      {label}
    </span>
  )
}

const countCompleted = ({ lessons }: CourseMapUnit) =>
  lessons.filter(({ progress }) => progress?.status === 'completed').length

// The unit the learner is on: the first with an unlocked lesson, else the
// first with any lesson not yet completed.
function currentUnitId(units: CourseMapUnit[]): string | undefined {
  const current =
    units.find(({ lessons }) =>
      lessons.some(({ progress }) => progress?.status === 'unlocked'),
    ) ??
    units.find(({ lessons }) =>
      lessons.some(({ progress }) => progress?.status !== 'completed'),
    )
  return current?.unit.id
}

function UnitSection({
  mapUnit,
  number,
  isLast,
  isCurrent,
  continueLessonId,
}: {
  mapUnit: CourseMapUnit
  number: number
  isLast: boolean
  isCurrent: boolean
  /** The one lesson of the course that offers "Continue". */
  continueLessonId: string | undefined
}) {
  const [open, setOpen] = useState(isCurrent)
  const total = mapUnit.lessons.length
  const completed = countCompleted(mapUnit)
  const isDone = total > 0 && completed === total
  const stepClass = isDone
    ? 'bg-mint-600 text-card'
    : isCurrent
      ? 'bg-lavender-200 text-lavender-700 ring-2 ring-lavender-500'
      : 'bg-lavender-100 text-lavender-600'

  return (
    <li className="relative pb-4 pl-11 last:pb-0 sm:pl-14">
      {!isLast && (
        <span
          aria-hidden="true"
          className={`absolute top-6 -bottom-6 left-[15px] w-0.5 sm:left-[19px] ${isDone ? 'bg-mint-600' : 'bg-line-strong'}`}
        />
      )}
      <span
        aria-hidden="true"
        className={`absolute top-5 left-0 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold sm:top-4 sm:h-10 sm:w-10 ${stepClass}`}
      >
        {isDone ? <Check size={17} strokeWidth={3} /> : number}
      </span>
      <div className="rounded-3xl bg-card shadow-card">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex w-full items-center gap-4 rounded-3xl p-5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-bold">{mapUnit.unit.title}</span>
            {mapUnit.unit.description && (
              <span className="mt-1 block text-sm text-muted">
                {mapUnit.unit.description}
              </span>
            )}
          </span>
          {total > 0 && (
            <span className="shrink-0 text-sm font-semibold tabular-nums text-subtle">
              <span className="sr-only">Completed lessons: </span>
              {completed} / {total}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            className={`shrink-0 text-subtle transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
            size={20}
          />
        </button>
        {open &&
          (total === 0 ? (
            <p className="px-5 pb-5 text-sm text-muted">No lessons yet.</p>
          ) : (
            <ul className="space-y-0.5 px-2 pb-2">
              {mapUnit.lessons.map(({ lesson, progress }) => {
                const isNext = lesson.id === continueLessonId
                return (
                  <li key={lesson.id}>
                    <Link
                      to={`/lessons/${lesson.id}`}
                      className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500 ${isNext ? 'bg-mint-100' : 'hover:bg-sand'}`}
                    >
                      <span
                        className={`font-semibold ${isNext ? 'text-mint-900' : 'text-ink-soft'}`}
                      >
                        {lesson.title}
                      </span>
                      {isNext ? (
                        <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary">
                          Continue
                          <ArrowRight aria-hidden="true" size={15} />
                        </span>
                      ) : (
                        <StatusPill status={progress?.status} />
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          ))}
      </div>
    </li>
  )
}

export default function CourseMapPage() {
  const {
    courseMap: { course, units },
  } = useLoaderData() as CourseMapLoaderData
  const openUnitId = currentUnitId(units)
  const lessons = units.flatMap((unit) => unit.lessons)
  const completed = units.reduce((sum, unit) => sum + countCompleted(unit), 0)
  const continueLessonId = lessons.find(
    ({ progress }) => progress?.status === 'unlocked',
  )?.lesson.id

  return (
    <PageSurface contentClassName="max-w-5xl">
      <AppHeader backTo="/" backLabel="Home" />
      <PageHeading eyebrow="YOUR LEARNING PATH" title={course.title}>
        <p className="mt-2 text-muted">{course.description}</p>
        {lessons.length > 0 && (
          <div className="mt-4 flex max-w-sm items-center gap-3">
            <div
              role="progressbar"
              aria-label="Course progress"
              aria-valuemin={0}
              aria-valuemax={lessons.length}
              aria-valuenow={completed}
              className="h-2 flex-1 overflow-hidden rounded-full bg-lavender-100"
            >
              <div
                className="h-full origin-left rounded-full bg-mint-600"
                style={{ transform: `scaleX(${completed / lessons.length})` }}
              />
            </div>
            <p className="text-sm font-semibold tabular-nums text-ink-muted">
              {completed} of {lessons.length} lessons
            </p>
          </div>
        )}
      </PageHeading>
      {units.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-card p-6 text-center shadow-card">
          <p className="font-bold">Your next unit will bloom here.</p>
          <p className="mt-1 text-sm text-muted">No units yet.</p>
        </div>
      ) : (
        <ol className="mt-6">
          {units.map((unit, index) => (
            <UnitSection
              key={unit.unit.id}
              mapUnit={unit}
              number={index + 1}
              isLast={index === units.length - 1}
              isCurrent={unit.unit.id === openUnitId}
              continueLessonId={continueLessonId}
            />
          ))}
        </ol>
      )}
    </PageSurface>
  )
}
