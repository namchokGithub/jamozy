import type { ReactNode } from 'react'
import type { TypingSessionState } from '../../domain/korean/typing-session'
import {
  HANGUL_TARGET_SIZES,
  type HangulTargetSize,
} from './hangul-target-layout'

/**
 * Marks a wrong key on the step still being typed. It alternates `a` and `b`
 * with each mistake, so repeating a mistake restarts the CSS animation.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function missMark({
  expectedKeys,
  keyIndex,
  mistakes,
}: TypingSessionState): 'a' | 'b' | undefined {
  const last = mistakes.at(-1)
  if (!last || last.syllableIndex !== expectedKeys[keyIndex]?.syllableIndex)
    return undefined
  return mistakes.length % 2 === 1 ? 'a' : 'b'
}

/** One syllable. Only the one being typed is raised and underlined. */
export default function TargetTile({
  size,
  current = false,
  miss,
  children,
  ...props
}: {
  size: HangulTargetSize
  current?: boolean
  miss?: 'a' | 'b'
  children?: ReactNode
  'data-testid'?: string
}) {
  return (
    <span
      className={`relative block shrink-0 rounded-2xl ${HANGUL_TARGET_SIZES[size].tile} ${current ? 'bg-lavender-50 shadow-card' : ''}`}
      data-current={current || undefined}
      data-miss={current ? miss : undefined}
      {...props}
    >
      {children}
      {current && (
        <span
          aria-hidden="true"
          className="target-underline absolute inset-x-[18%] bottom-1 h-1 rounded-full bg-glyph-current"
        />
      )}
    </span>
  )
}
