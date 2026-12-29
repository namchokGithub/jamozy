/**
 * How big the Hangul target's syllable tiles are. Tiles have a real size
 * rather than a CSS scale, so a long target wraps where it is actually full.
 * {@link targetSizeFor} picks one size for a whole lesson.
 */
export type HangulTargetSize = 'large' | 'medium' | 'small'

interface TargetSizeClasses {
  /** Width and height of a syllable tile. */
  tile: string
  /** Inner padding of an SVG tile. */
  padding: string
  /** Size of a typed space between words. */
  space: string
  /** Gap between tiles, both inside a word and between words. */
  gap: string
}

export const HANGUL_TARGET_SIZES: Record<HangulTargetSize, TargetSizeClasses> =
  {
    large: {
      tile: 'h-16 w-16 sm:h-36 sm:w-36',
      padding: 'p-1 sm:p-2',
      space: 'h-16 w-5 pb-2 sm:h-36 sm:w-11 sm:pb-4',
      gap: 'gap-1 sm:gap-2',
    },
    medium: {
      tile: 'h-16 w-16 sm:h-26 sm:w-26',
      padding: 'p-1 sm:p-1.5',
      space: 'h-16 w-5 pb-2 sm:h-26 sm:w-8 sm:pb-3',
      gap: 'gap-1 sm:gap-2',
    },
    small: {
      tile: 'h-12 w-12 sm:h-18 sm:w-18',
      padding: 'p-0.5 sm:p-1',
      space: 'h-12 w-4 pb-1.5 sm:h-18 sm:w-6 sm:pb-2',
      gap: 'gap-1 sm:gap-1.5',
    },
  }

/**
 * One size for every target of a lesson, set by the longest, so the glyphs
 * and the keyboard below do not jump between exercises. Spaces count, since
 * each takes a step.
 */
export function targetSizeFor(targets: string[]): HangulTargetSize {
  const longest = Math.max(0, ...targets.map((text) => Array.from(text).length))
  if (longest <= 5) return 'large'
  if (longest <= 8) return 'medium'
  return 'small'
}

export type TargetSegment<T> =
  { kind: 'word'; items: T[] } | { kind: 'space'; item: T }

/**
 * Splits a target's tiles into words and the spaces between them, so a line
 * can break only at a space and never inside a word.
 */
export function segmentTargetWords<T>(
  items: T[],
  isSpace: (item: T) => boolean,
): TargetSegment<T>[] {
  const segments: TargetSegment<T>[] = []
  for (const item of items) {
    if (isSpace(item)) {
      segments.push({ kind: 'space', item })
      continue
    }
    const last = segments.at(-1)
    if (last?.kind === 'word') last.items.push(item)
    else segments.push({ kind: 'word', items: [item] })
  }
  return segments
}
