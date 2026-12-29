import {
  isKoreanJamoKey,
  isTypingInputKey,
  KEY_TO_JAMO,
} from '../../domain/korean/keymap'
import type { KeyboardFeedback } from './keyboard-feedback'
import { shiftCodeFor } from './shift-hand'

export type KeyVisualState =
  'idle' | 'target' | 'active' | 'previous' | 'wrong' | 'dimmed'

export type KeyFocusLevel = 'target' | 'nearby' | 'other'

export type KeyboardKey = {
  code: string
  label?: string
  wide?: 'tab' | 'caps' | 'shift' | 'enter' | 'space'
}

interface VirtualKeyProps {
  keyboardKey: KeyboardKey
  nextKey?: { code: string; shift: boolean }
  feedback?: KeyboardFeedback
  previousFeedback?: KeyboardFeedback
  showEnglishKeys: boolean
  virtualShiftActive: boolean
  isPressed: boolean
  focusLevel: KeyFocusLevel
  canInteract: boolean
  onPress: (code: string, shiftKey: boolean) => void
  onUtilityPress?: (code: string) => void
  onShiftToggle: () => void
  // Below `sm`, draws the key like a phone keyboard; `sm` and up is unchanged.
  mobileStyle?: boolean
}

function englishLabel(code: string): string {
  if (code === 'Comma') return ','
  if (code === 'Period') return '.'
  if (code === 'Slash') return '/'
  return code.replace('Key', '').toLowerCase()
}

const MOBILE_UTILITY_LABELS: Record<string, string> = {
  Tab: '⇥',
  CapsLock: '⇪',
  Enter: '↵',
  ShiftLeft: '⇧',
  ShiftRight: '⇧',
}

function keyWidth(wide: KeyboardKey['wide']): string {
  if (wide === 'tab') return 'basis-[9%]'
  if (wide === 'caps') return 'basis-[12%]'
  if (wide === 'shift') return 'basis-[15%]'
  if (wide === 'enter') return 'basis-[12%]'
  if (wide === 'space') return 'basis-[45%]'
  return 'min-w-0 flex-1'
}

function getVisualState(
  code: string,
  isJamoKey: boolean,
  nextKey: VirtualKeyProps['nextKey'],
  feedback: KeyboardFeedback | undefined,
  previousFeedback: KeyboardFeedback | undefined,
): KeyVisualState {
  if (feedback?.code === code)
    return feedback.outcome === 'correct' ? 'active' : 'wrong'
  if (nextKey?.code === code) return 'target'
  if (previousFeedback?.code === code) return 'previous'
  if (isJamoKey && nextKey) return 'dimmed'
  return 'idle'
}

/** Colors of a keycap: `face` is the top, `edge` the side under it. */
interface KeycapLook {
  face: string
  edge: string
}

// The states a learner reacts to appear at once; only the return to rest
// fades, so the next key is never late.
const RESTING = 'transition-colors duration-150'
const SHIFT_LOOK: KeycapLook = {
  face: 'border-peach-300 bg-peach-100 text-peach-700',
  edge: 'bg-peach-300',
}
const STATE_LOOKS: Partial<Record<KeyVisualState, KeycapLook>> = {
  target: {
    face: 'border-mint-600 bg-mint-200 text-mint-900',
    edge: 'bg-mint-600',
  },
  active: {
    face: 'border-sky-300 bg-sky-100 text-sky-700',
    edge: 'bg-sky-300',
  },
  wrong: {
    face: 'border-coral-400 bg-coral-100 text-coral-700',
    edge: 'bg-coral-400',
  },
  previous: {
    face: `border-lavender-300 bg-lavender-50 text-lavender-700 ${RESTING}`,
    edge: 'bg-lavender-300',
  },
}

function restingLook(isUtilityKey: boolean, focus: KeyFocusLevel): KeycapLook {
  return {
    face: `border-line ${isUtilityKey || focus === 'other' ? 'bg-sand' : 'bg-surface'} text-ink-soft ${RESTING}`,
    edge: 'bg-line-strong',
  }
}

export default function VirtualKey({
  keyboardKey,
  nextKey,
  feedback,
  previousFeedback,
  showEnglishKeys,
  virtualShiftActive,
  isPressed,
  focusLevel,
  canInteract,
  onPress,
  onUtilityPress,
  onShiftToggle,
  mobileStyle = false,
}: VirtualKeyProps) {
  const { code, label, wide } = keyboardKey
  const jamo = KEY_TO_JAMO[code]
  const isShiftKey = code === 'ShiftLeft' || code === 'ShiftRight'
  const isTypingKey = isTypingInputKey(code)
  const isSoundUtilityKey = ['Tab', 'CapsLock', 'Enter'].includes(code)
  const displayLabel = label ?? englishLabel(code)
  const hasHomeRowMarker = code === 'KeyF' || code === 'KeyJ'
  const canPress =
    canInteract && (isTypingKey || isShiftKey || isSoundUtilityKey)
  const visualState = getVisualState(
    code,
    isKoreanJamoKey(code),
    nextKey,
    feedback,
    previousFeedback,
  )
  // Shows the Shift of the other hand; either one is accepted.
  const isNextShift =
    nextKey?.shift === true && code === shiftCodeFor(nextKey.code)
  const isSelectedShift = isShiftKey && virtualShiftActive
  const { face, edge } =
    isNextShift || isSelectedShift
      ? SHIFT_LOOK
      : (STATE_LOOKS[visualState] ??
        restingLook(isShiftKey || isSoundUtilityKey, focusLevel))
  // Alternates so that a repeated mistake restarts the CSS animation.
  const miss =
    visualState === 'wrong' && feedback
      ? feedback.id % 2 === 1
        ? 'a'
        : 'b'
      : undefined

  // Like a phone keyboard, a held Shift shows each key's shifted jamo.
  const mobileJamo =
    jamo && (virtualShiftActive || nextKey?.shift)
      ? (jamo.shift ?? jamo.base)
      : jamo?.base
  const desktopOnly = mobileStyle ? 'hidden sm:inline' : ''
  // Lifts the labels clear of the home-row marker, on every key so rows align.
  const labelLiftClass = jamo ? (mobileStyle ? 'sm:pb-1.5' : 'pb-1.5') : ''
  const keyShapeClass = mobileStyle ? 'h-11 px-0 sm:h-12 sm:px-1' : 'h-12 px-1'

  const handleClick = () => {
    if (!canInteract) return
    if (isShiftKey) {
      onUtilityPress?.(code)
      onShiftToggle()
      return
    }
    if (isTypingKey) onPress(code, virtualShiftActive)
    if (isSoundUtilityKey) onUtilityPress?.(code)
  }

  return (
    <div className={`relative ${keyWidth(wide)}`} data-miss={miss}>
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-1 -bottom-[3px] rounded-[10px] shadow-key ${edge}`}
      />
      <button
        type="button"
        data-state={visualState}
        data-next-shift={isNextShift || undefined}
        className={`keycap relative flex w-full flex-col items-center justify-center rounded-[10px] border text-sm ${keyShapeClass} ${labelLiftClass} ${face} ${isPressed ? 'keycap-pressed' : ''} ${isSelectedShift ? 'ring-2 ring-inset ring-peach-300' : ''} ${canPress ? 'cursor-pointer touch-manipulation' : 'cursor-default'} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500`}
        aria-label={displayLabel}
        aria-pressed={isShiftKey ? virtualShiftActive : undefined}
        disabled={!canPress}
        onClick={handleClick}
      >
        {jamo ? (
          <>
            {jamo.shift && (
              <span
                className={`absolute top-1 right-1.5 text-sm font-medium leading-none text-coral-700 ${desktopOnly}`}
              >
                {jamo.shift}
              </span>
            )}
            {mobileStyle && (
              <span className="text-[25px] leading-6 sm:hidden">
                {mobileJamo}
              </span>
            )}
            <span className={`text-xl font-medium leading-5 ${desktopOnly}`}>
              {jamo.base}
            </span>
            {showEnglishKeys && (
              <span
                className={`mt-0.5 text-xs leading-3 ${visualState === 'target' ? 'text-mint-900' : 'text-key-label'} ${desktopOnly}`}
              >
                {englishLabel(code)}
              </span>
            )}
            {hasHomeRowMarker && (
              <span
                aria-hidden="true"
                className="absolute bottom-0.5 h-0.5 w-4 rounded-full bg-key-label"
              />
            )}
          </>
        ) : (
          <>
            {mobileStyle && (
              <span className="text-xs font-semibold sm:hidden">
                {MOBILE_UTILITY_LABELS[code] ?? displayLabel}
              </span>
            )}
            <span className={`text-xs font-semibold ${desktopOnly}`}>
              {displayLabel}
            </span>
          </>
        )}
        {(isNextShift || visualState === 'target') && !isPressed && (
          <span
            aria-hidden="true"
            className={`key-pulse pointer-events-none absolute -inset-px rounded-[10px] ring-2 ${isNextShift ? 'ring-peach-300' : 'ring-mint-600'}`}
          />
        )}
      </button>
    </div>
  )
}
