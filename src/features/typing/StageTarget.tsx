import { memo } from 'react'
import type { TypingSessionState } from '../../domain/korean/typing-session'
import HangulTarget from './HangulTarget'
import {
  HANGUL_TARGET_SIZES,
  targetSizeFor,
  type HangulTargetSize,
} from './hangul-target-layout'
import { TargetWords } from './JamoSvgHangulTarget'
import TargetTile from './TargetTile'

interface StageTargetProps {
  session: TypingSessionState
  /** Every target of the lesson; they set one size and one height for all. */
  lessonTargets: string[]
  className?: string
}

/**
 * The Hangul target at a size and height that stay fixed for the lesson, so
 * the keyboard below never moves between exercises.
 */
export default function StageTarget({
  session,
  lessonTargets,
  className = '',
}: StageTargetProps) {
  const size = targetSizeFor(lessonTargets)
  // Only word lengths affect the layout, so equal shapes are measured once.
  const shapes = [
    ...new Set(lessonTargets.map((text) => text.replace(/[^ ]/gu, 'x'))),
  ].join('\n')
  return (
    <div className={`grid items-center ${className}`}>
      <ReservedSpace shapes={shapes} size={size} />
      <HangulTarget
        session={session}
        size={size}
        className="col-start-1 row-start-1"
      />
    </div>
  )
}

// Lays every shape out unseen in the same grid cell. The browser then sizes
// the cell for the tallest one at the current width, wrapping included.
const ReservedSpace = memo(function ReservedSpace({
  shapes,
  size,
}: {
  shapes: string
  size: HangulTargetSize
}) {
  const { gap, space } = HANGUL_TARGET_SIZES[size]
  return shapes.split('\n').map((shape) => (
    <div
      key={shape}
      aria-hidden="true"
      className={`invisible col-start-1 row-start-1 flex flex-wrap justify-center ${gap}`}
    >
      <TargetWords
        items={Array.from(shape, (character, index) => ({ character, index }))}
        isSpace={({ character }) => character === ' '}
        size={size}
        renderTile={({ character, index }) =>
          character === ' ' ? (
            <span key={index} className={space} />
          ) : (
            <TargetTile key={index} size={size} />
          )
        }
      />
    </div>
  ))
})
