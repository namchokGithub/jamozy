import { useEffect, useState } from 'react'

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts from 0 to `target` once, on mount. Reduced motion shows it at once. */
export function useCountUp(target: number, durationMs = 700): number {
  const [value, setValue] = useState(() =>
    prefersReducedMotion() ? target : 0,
  )
  useEffect(() => {
    if (prefersReducedMotion()) return
    const start = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(Math.max((now - start) / durationMs, 0), 1)
      setValue(Math.round(target * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [target, durationMs])
  return value
}
