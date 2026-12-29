const LEFT_HAND_KEYS = new Set(
  Array.from('QWERTASDFGZXCVB', (letter) => `Key${letter}`),
)

/** The Shift to hold for a key: the one under the other hand. */
export function shiftCodeFor(code: string): 'ShiftLeft' | 'ShiftRight' {
  return LEFT_HAND_KEYS.has(code) ? 'ShiftRight' : 'ShiftLeft'
}
