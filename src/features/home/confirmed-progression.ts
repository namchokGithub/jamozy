import { create } from 'zustand'
import {
  laterCyclePosition,
  type CyclePosition,
} from '../../domain/models/user-profile'

interface ConfirmedProgression {
  userId: string
  position: CyclePosition
}

// The newest EXP position a Home save has confirmed since the page loaded.
const useStore = create<{ latest: ConfirmedProgression | null }>(() => ({
  latest: null,
}))

/** Records a saved session's EXP position. Repeats and older ones are no-ops. */
export function confirmProgression(userId: string, position: CyclePosition) {
  useStore.setState(({ latest }) => ({
    latest: {
      userId,
      position:
        latest?.userId === userId
          ? laterCyclePosition(latest.position, position)
          : position,
    },
  }))
}

/**
 * The learner's EXP position: the one the page loaded, or a newer one a Home
 * save has confirmed since. Both are absolute, so nothing is counted twice.
 */
export function useProgression(
  userId: string,
  loaded: CyclePosition,
): CyclePosition {
  const latest = useStore((state) => state.latest)
  return latest && latest.userId === userId
    ? laterCyclePosition(loaded, latest.position)
    : loaded
}
