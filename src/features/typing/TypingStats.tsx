import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import {
  comboLook,
  liveTypingStats,
  type KeystrokeTotals,
} from './live-typing-stats'
import type { Combo } from './useCombo'

const badgeClass =
  'rounded-lg border border-line bg-card px-1.5 py-0.5 sm:px-2 text-xs font-semibold tabular-nums text-subtle'

interface TypingStatsProps {
  startedAt: Date
  keystrokes: KeystrokeTotals
  combo?: Combo
  /** Place in the lesson, such as `2 / 5`. */
  position?: string
  className?: string
}

/** Live WPM, accuracy, combo, and place in the lesson. Owns its own clock. */
export default function TypingStats({
  startedAt,
  keystrokes,
  combo,
  position,
  className = '',
}: TypingStatsProps) {
  const [nowMs, setNowMs] = useState(0)
  const startedAtMs = startedAt.getTime()
  useEffect(() => {
    const updateNow = () => setNowMs(Date.now())
    updateNow()
    const intervalId = window.setInterval(updateNow, 1000)
    return () => window.clearInterval(intervalId)
  }, [startedAtMs])
  const { wpm, accuracy } = liveTypingStats(keystrokes, startedAtMs, nowMs)

  return (
    <div className={`flex flex-wrap justify-end gap-1.5 ${className}`}>
      <span className={badgeClass}>
        WPM{' '}
        <strong className="inline-block min-w-[3ch] text-right text-ink-muted">
          {wpm}
        </strong>
      </span>
      <span className={badgeClass}>
        ACC{' '}
        <strong className="inline-block min-w-[5ch] text-right text-ink-muted">
          {accuracy}%
        </strong>
      </span>
      {combo && <ComboBadge combo={combo} />}
      {position && (
        <span className="rounded-lg border border-line bg-lavender-100 px-1.5 py-0.5 sm:px-2 text-xs font-semibold tabular-nums text-lavender-600">
          {position}
        </span>
      )}
    </div>
  )
}

function ComboBadge({ combo: { count, breaks } }: { combo: Combo }) {
  const { className, scale } = comboLook(count)
  return (
    <motion.span
      animate={{ scale: [scale, scale * 1.12, scale] }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className={`relative inline-flex items-center gap-1 overflow-hidden rounded-lg border px-1.5 py-0.5 sm:px-2 text-xs font-bold tabular-nums ${className}`}
    >
      {breaks > 0 && (
        <motion.span
          key={breaks}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-coral-400"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.65, 0] }}
          transition={{ duration: 0.42, ease: 'easeOut' }}
        />
      )}
      <Sparkles aria-hidden="true" size={12} strokeWidth={2.25} />
      <span className="relative">
        Combo{' '}
        <span className="inline-block min-w-[4ch] text-left">x{count}</span>
      </span>
    </motion.span>
  )
}
