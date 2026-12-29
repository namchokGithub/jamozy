import { useSyncExternalStore } from 'react'

// Tailwind's `lg`, where the lesson list fits beside the practice area.
const DESKTOP_QUERY = '(min-width: 64rem)'

const query = () =>
  typeof window.matchMedia === 'function'
    ? window.matchMedia(DESKTOP_QUERY)
    : null

function subscribe(onChange: () => void) {
  const media = query()
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

/** Lets a page mount one layout instead of hiding a second copy with CSS. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => query()?.matches ?? true)
}
