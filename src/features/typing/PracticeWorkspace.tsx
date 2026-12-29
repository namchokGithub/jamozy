import type { PropsWithChildren, ReactNode } from 'react'
import type { TypingSessionState } from '../../domain/korean/typing-session'
import ExerciseHint from './ExerciseHint'
import FocusModeButton from './FocusModeButton'
import StageTarget from './StageTarget'

interface PracticeWorkspaceProps extends PropsWithChildren {
  /** A control at the left edge of the header. */
  leading?: ReactNode
  title?: string
  /** Live numbers at the right edge of the header. */
  stats?: ReactNode
  session: TypingSessionState
  /** Every target of the lesson, in any order. */
  lessonTargets: string[]
  /** Shows the step progress and these words under the target. */
  details?: { meaning: string; romanization: string | null }
  /** `null` keeps the space of the hint, so exercises without one do not shift. */
  hint?: string | null
  className?: string
}

/**
 * The one card everything about typing sits in: header, target, and, as
 * children, the keyboard and hand guide. The card owns the width, padding, and
 * gaps, so every section shares the same edges and center line.
 */
export default function PracticeWorkspace({
  leading,
  title,
  stats,
  session,
  lessonTargets,
  details,
  hint,
  className = '',
  children,
}: PracticeWorkspaceProps) {
  return (
    <div
      className={`mx-auto flex max-w-5xl flex-col gap-2 rounded-3xl bg-card p-1 pb-3 shadow-card outline-none sm:p-3 ${className}`}
      data-typing-area
      tabIndex={-1}
    >
      <div className="flex min-h-11 items-center justify-end gap-3 border-b border-line-soft px-2 py-1 sm:px-1 sm:pt-0 sm:pb-2">
        {leading && <div className="-my-1.5 shrink-0">{leading}</div>}
        {title && (
          <p className="min-w-0 flex-1 truncate text-sm font-bold text-ink-muted sm:pl-2">
            {title}
          </p>
        )}
        {stats}
        <FocusModeButton />
      </div>
      <div className="rounded-2xl bg-page-soft px-2 py-3 text-center sm:px-3">
        <StageTarget session={session} lessonTargets={lessonTargets} />
        {(details || hint !== undefined) && (
          <div className="relative mt-3 min-h-8 sm:px-10">
            {details && <TargetDetails session={session} {...details} />}
            {/* On phones it sits beside the bar, so the words get the full width. */}
            <div className="absolute -top-2 right-0 sm:top-auto sm:bottom-0">
              {/* Keyed, so an open hint closes when the exercise changes. */}
              <ExerciseHint key={hint} hint={hint ?? null} />
            </div>
          </div>
        )}
      </div>
      {children}
    </div>
  )
}

function TargetDetails({
  session,
  meaning,
  romanization,
}: {
  session: TypingSessionState
  meaning: string
  romanization: string | null
}) {
  const completedSteps = session.keyIndex
  const totalSteps = session.expectedKeys.length
  return (
    <>
      {/* Equal side columns keep the bar itself on the center line. */}
      <div className="mx-auto grid h-4 max-w-52 grid-cols-[3rem_1fr_3rem] items-center gap-2.5 sm:max-w-80">
        <div
          className="col-start-2 h-1.5 overflow-hidden rounded-full bg-lavender-100"
          role="progressbar"
          aria-label="Typing progress"
          aria-valuemin={0}
          aria-valuemax={totalSteps}
          aria-valuenow={completedSteps}
        >
          <div
            className="h-full w-full origin-left rounded-full bg-rose-500 transition-transform duration-150"
            style={{
              transform: `scaleX(${totalSteps === 0 ? 0 : completedSteps / totalSteps})`,
            }}
          />
        </div>
        <p className="text-left text-xs font-semibold whitespace-nowrap tabular-nums text-subtle">
          {completedSteps} / {totalSteps}
        </p>
      </div>
      <div className="mt-1.5 flex h-10 flex-col text-sm leading-5 sm:h-5 sm:flex-row sm:justify-center sm:gap-3">
        <p className="min-w-0 truncate font-medium text-ink-muted">{meaning}</p>
        <p className="min-w-0 truncate text-lavender-600 italic">
          {romanization}
        </p>
      </div>
    </>
  )
}
