import { useLayoutEffect } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { escapeBelongsToOverlay } from './typing-key-target'
import {
  updateWorkspacePreferences,
  useWorkspacePreferences,
} from './workspace-preferences'

/**
 * Turns Focus Mode on and off. While it is on, everything marked
 * `data-focus-hide` is hidden with CSS, so nothing remounts and the typing
 * session goes on. It applies only while this button is on the page, so
 * results and other pages always show their navigation.
 */
export default function FocusModeButton() {
  const { focusMode } = useWorkspacePreferences()

  useLayoutEffect(() => {
    if (!focusMode) return
    const root = document.documentElement
    root.dataset.focusMode = ''
    root.scrollTop = 0
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !escapeBelongsToOverlay())
        updateWorkspacePreferences({ focusMode: false })
    }
    // Capture runs before an overlay's own Esc handler closes it.
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      delete root.dataset.focusMode
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [focusMode])

  const Icon = focusMode ? Minimize2 : Maximize2
  return (
    <button
      type="button"
      aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
      title={focusMode ? 'Exit focus mode (Esc)' : 'Enter focus mode'}
      onClick={() => updateWorkspacePreferences({ focusMode: !focusMode })}
      // Taller than the row it sits in; the margin keeps the row's height.
      className="-my-1.5 flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-sand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500"
    >
      <Icon aria-hidden="true" size={17} />
      {focusMode && <span className="whitespace-nowrap">Exit focus</span>}
    </button>
  )
}
