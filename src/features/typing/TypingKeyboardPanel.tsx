import { useCallback } from 'react'
import type { ExpectedKey } from '../../domain/korean/target-sequence'
import ExerciseHint from './ExerciseHint'
import FingerPlacementGuide from './FingerPlacementGuide'
import { useKeyboardFeedback } from './keyboard-feedback'
import { useKeyboardSound } from './useKeyboardSound'
import { usePressedKeyCodes } from './usePressedKeyCodes'
import type { SoundSettings } from './useResolvedSoundSettings'
import { useTypingKeydown } from './useTypingKeydown'
import VirtualKeyboard from './VirtualKeyboard'

interface TypingKeyboardPanelProps {
  nextKey: ExpectedKey | undefined
  /** Reads the key due now from the store, fresher than the last render. */
  getExpectedKey: () => ExpectedKey | undefined
  onKeyPress: (code: string, shiftKey: boolean) => void
  sound: SoundSettings
  showKeyboard?: boolean
  showEnglishKeys?: boolean
  exerciseId?: string
  hint?: string | null
}

/**
 * Takes physical and on-screen keys for a typing session and shows the
 * keyboard and finger guide. Mounted only while a session is being typed.
 * Pressed keys and key feedback live here, so they re-render only this panel.
 */
export default function TypingKeyboardPanel({
  nextKey,
  getExpectedKey,
  onKeyPress,
  sound,
  showKeyboard = true,
  showEnglishKeys = true,
  exerciseId,
  hint = null,
}: TypingKeyboardPanelProps) {
  const pressedCodes = usePressedKeyCodes()
  const playVirtualKey = useKeyboardSound(
    sound.soundEnabled,
    sound.keyboardSoundPack,
  )
  const { feedback, previousFeedback, recordAttempt } = useKeyboardFeedback()
  const handleKeyPress = useCallback(
    (code: string, shiftKey: boolean) => {
      recordAttempt(getExpectedKey(), code, shiftKey)
      onKeyPress(code, shiftKey)
    },
    [getExpectedKey, onKeyPress, recordAttempt],
  )
  useTypingKeydown(handleKeyPress)

  if (!showKeyboard) return <ExerciseHint key={exerciseId} hint={hint} />
  return (
    <>
      <VirtualKeyboard
        nextKey={nextKey}
        feedback={feedback}
        previousFeedback={previousFeedback}
        showEnglishKeys={showEnglishKeys}
        // Keyboard opacity is on hold: the setting stays stored but is not
        // offered, so the guide is always fully visible.
        opacity={1}
        onKeyPress={(code, shiftKey) => {
          playVirtualKey(code)
          handleKeyPress(code, shiftKey)
        }}
        onUtilityKeyPress={playVirtualKey}
        pressedCodes={pressedCodes}
        mobileStyle
      />
      <div className="hidden sm:block">
        <FingerPlacementGuide
          nextKey={nextKey}
          pressedCodes={pressedCodes}
          hint={hint}
          exerciseId={exerciseId}
        />
      </div>
      <div className="sm:hidden">
        <ExerciseHint key={exerciseId} hint={hint} />
      </div>
    </>
  )
}
