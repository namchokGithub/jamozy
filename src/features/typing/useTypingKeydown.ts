import { useEffect } from 'react'
import { isTypingInputKey } from '../../domain/korean/keymap'
import { isKeyForOtherControl, TYPING_AREA_SELECTOR } from './typing-key-target'

/** Sends physical typing keys to the session, wherever focus is on the page. */
export function useTypingKeydown(
  onKeyPress: (code: string, shiftKey: boolean) => void,
) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (!isTypingInputKey(event.code)) return
      if (isKeyForOtherControl(event)) return
      event.preventDefault()
      // Typing takes focus from a control the learner used before, such as a
      // lesson card, so a later Space types instead of pressing it again.
      if (
        event.target instanceof HTMLElement &&
        event.target !== document.body &&
        !event.target.closest(TYPING_AREA_SELECTOR)
      )
        document
          .querySelector<HTMLElement>(TYPING_AREA_SELECTOR)
          ?.focus({ preventScroll: true })
      onKeyPress(event.code, event.shiftKey)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onKeyPress])
}
