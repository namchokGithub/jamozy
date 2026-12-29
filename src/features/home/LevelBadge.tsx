import { Link } from 'react-router'
import {
  levelProgress,
  type CyclePosition,
} from '../../domain/models/user-profile'
import { formatCount } from '../profile/format-exp'
import { useProgression } from './confirmed-progression'

/**
 * Level and progress to the next one in the Home header, from saved EXP only.
 * The EXP numbers are on Profile; here only screen readers get them.
 */
export default function LevelBadge({
  userId,
  loaded,
}: {
  userId: string
  loaded: CyclePosition
}) {
  const { currentExp, rebirthCount } = useProgression(userId, loaded)
  const { level, expIntoLevel, expToNextLevel } = levelProgress(
    currentExp,
    rebirthCount,
  )
  const exp = `${formatCount(expIntoLevel)} / ${formatCount(expToNextLevel)} EXP`
  return (
    <Link
      to="/profile"
      aria-label={`Level ${level}, ${exp}`}
      className="flex h-10 shrink-0 items-center gap-3 rounded-full bg-card px-3.5 text-sm shadow-card transition-colors hover:bg-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500"
    >
      <span className="font-bold tabular-nums text-ink">Lv {level}</span>
      <span className="hidden h-2 w-20 overflow-hidden rounded-full bg-lavender-100 sm:block lg:w-28">
        <span
          className="block h-full origin-left rounded-full bg-mint-600 transition-transform duration-200 motion-reduce:transition-none"
          style={{ transform: `scaleX(${expIntoLevel / expToNextLevel})` }}
        />
      </span>
    </Link>
  )
}
