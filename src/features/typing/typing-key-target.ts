/** Marks the practice area, where Space always types. */
export const TYPING_AREA_SELECTOR = '[data-typing-area]'

const EDITABLE = 'input, textarea, select, [contenteditable="true"]'
const OPEN_OVERLAY = '[role="dialog"], [role="menu"], [role="listbox"]'
const SPACE_ACTIVATED = 'button, summary, [role="button"]'

/** Marks an open popover that Esc closes before anything behind it. */
const OPEN_POPOVER = '[data-open-popover]'

/** True while something open on the page should take Esc for itself. */
export function escapeBelongsToOverlay(): boolean {
  return document.querySelector(`${OPEN_OVERLAY}, ${OPEN_POPOVER}`) !== null
}

/**
 * True when a key press is meant for another control on the page, such as the
 * sign-in fields, so the typing session must leave it alone.
 */
export function isKeyForOtherControl(event: KeyboardEvent): boolean {
  if (document.querySelector(OPEN_OVERLAY)) return true
  const target = event.target
  if (!(target instanceof Element)) return false
  if (target.closest(EDITABLE)) return true
  return (
    event.code === 'Space' &&
    !target.closest(TYPING_AREA_SELECTOR) &&
    target.closest(SPACE_ACTIVATED) !== null
  )
}
