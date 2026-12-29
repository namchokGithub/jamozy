import { useId } from 'react'
import { Lightbulb } from 'lucide-react'

export default function ExerciseHint({
  hint,
  compact = false,
}: {
  hint: string | null
  /** Just the button, for a row of controls at the right edge. */
  compact?: boolean
}) {
  const tooltipId = useId()
  if (!hint?.trim()) return null

  return (
    <div
      className={`group relative flex justify-center ${compact ? '' : 'mt-3'}`}
    >
      <button
        type="button"
        aria-label="Show exercise hint"
        aria-describedby={tooltipId}
        onKeyDown={(event) => event.stopPropagation()}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-peach-100 bg-peach-50 text-peach-700 shadow-sm transition hover:bg-peach-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500"
      >
        <Lightbulb aria-hidden="true" size={17} />
      </button>
      <div
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute bottom-full z-10 mb-2 ${compact ? 'right-0' : ''} w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-peach-100 bg-page-soft px-4 py-3 text-center text-sm leading-6 whitespace-pre-wrap text-peach-700 opacity-0 shadow-popover transition group-hover:opacity-100 group-focus-within:opacity-100`}
      >
        {hint.trim()}
      </div>
    </div>
  )
}
