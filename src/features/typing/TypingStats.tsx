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
  'rounded-lg border border-line bg-card px-2 py-0.5 text-xs font-semibold tabular-nums text-subtle'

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
        WPM <strong className="ml-0.5 text-muted">{wpm}</strong>
      </span>
      <span className={badgeClass}>
        ACC <strong className="ml-0.5 text-muted">{accuracy}%</strong>
      </span>
      {combo && <ComboBadge combo={combo} />}
      {position && (
        <span className="rounded-lg border border-line bg-lavender-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-lavender-600">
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
      className={`relative inline-flex items-center gap-1 overflow-hidden rounded-lg border px-2 py-0.5 text-xs font-bold tabular-nums ${className}`}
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
      <span className="relative">Combo x{count}</span>
    </motion.span>
  )
}
