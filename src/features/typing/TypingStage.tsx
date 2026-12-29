import type { ReactNode } from 'react'
import type { TypingSessionState } from '../../domain/korean/typing-session'
import FocusModeButton from './FocusModeButton'
import StageTarget from './StageTarget'

interface TypingStageProps {
  /** Names the lesson beside the live stats. */
  title?: string
  /** A control shown before the title. */
  leading?: ReactNode
  session: TypingSessionState
  stats: ReactNode
  meaning: string
  romanization: string | null
  /** Every target of the lesson, in any order. */
  lessonTargets: string[]
}

/** Home's practice card: live stats, the Hangul target, steps, and meaning. */
export default function TypingStage({
  title,
  leading,
  session,
  stats,
  meaning,
  romanization,
  lessonTargets,
}: TypingStageProps) {
  const completedSteps = session.keyIndex
  const totalSteps = session.expectedKeys.length

  return (
    <div className="rounded-3xl bg-card p-3 text-center shadow-card sm:p-4">
      <div className="flex min-h-8 items-center justify-end gap-3">
        {/* Taller than the row; the margin keeps the stage the same height. */}
        {leading && <div className="-my-1.5 shrink-0">{leading}</div>}
        {title && (
          <p className="min-w-0 flex-1 truncate text-left text-sm font-bold text-ink-muted">
            {title}
          </p>
        )}
        {stats}
        <FocusModeButton />
      </div>
      <StageTarget
        className="mt-2"
        session={session}
        lessonTargets={lessonTargets}
      />
      <div className="mx-auto mt-3 flex h-4 max-w-60 items-center gap-2.5">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-lavender-100"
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
        <p className="min-w-[5ch] text-left text-xs font-semibold tabular-nums text-subtle">
          {completedSteps} / {totalSteps}
        </p>
      </div>
      <div className="mt-1.5 text-sm">
        <p className="h-5 truncate font-medium text-ink-muted">{meaning}</p>
        <p className="h-5 truncate italic text-lavender-600">{romanization}</p>
      </div>
    </div>
  )
}
