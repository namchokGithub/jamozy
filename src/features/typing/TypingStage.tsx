import type { ReactNode } from 'react'
import type { TypingSessionState } from '../../domain/korean/typing-session'
import HangulTarget from './HangulTarget'
import type { HangulTargetSize } from './hangul-target-layout'

interface TypingStageProps {
  /** Names the lesson beside the live stats. */
  title?: string
  /** A control shown before the title. */
  leading?: ReactNode
  session: TypingSessionState
  stats: ReactNode
  meaning: string
  romanization: string | null
  targetClassName: string
  targetSize?: HangulTargetSize
}

/** Home's practice card: live stats, the Hangul target, steps, and meaning. */
export default function TypingStage({
  title,
  leading,
  session,
  stats,
  meaning,
  romanization,
  targetClassName,
  targetSize,
}: TypingStageProps) {
  const completedSteps = session.keyIndex
  const totalSteps = session.expectedKeys.length
  const progressPercent =
    totalSteps === 0 ? 0 : (completedSteps / totalSteps) * 100

  return (
    <div className="rounded-3xl bg-card p-3 text-center shadow-card sm:p-4">
      <div className="flex items-center justify-end gap-3">
        {leading}
        {title && (
          <p className="min-w-0 flex-1 truncate text-left text-sm font-bold text-ink-muted">
            {title}
          </p>
        )}
        {stats}
      </div>
      <HangulTarget
        session={session}
        className={targetClassName}
        size={targetSize}
      />
      <div className="mx-auto mt-4 max-w-44 sm:mt-2.25">
        <p className="text-xs font-semibold tabular-nums text-subtle">
          {completedSteps} / {totalSteps} steps
        </p>
        <div
          className="mt-1 h-1 overflow-hidden rounded-full bg-lavender-100"
          role="progressbar"
          aria-label="Typing progress"
          aria-valuemin={0}
          aria-valuemax={totalSteps}
          aria-valuenow={completedSteps}
        >
          <div
            className="h-full rounded-full bg-rose-500 transition-[width] duration-150"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
      <div className="mt-5 grid h-9 grid-rows-2 text-xs text-subtle">
        <div className="h-4 max-w-full truncate">
          {meaning || <span className="italic">No meaning</span>}
        </div>
        <div className="h-4 max-w-full truncate italic">
          {romanization ? (
            <span className="text-lavender-600">{romanization}</span>
          ) : (
            'No romanization'
          )}
        </div>
      </div>
    </div>
  )
}
