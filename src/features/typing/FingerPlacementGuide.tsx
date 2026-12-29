import { Info } from 'lucide-react'
import { motion } from 'motion/react'
import ExerciseHint from './ExerciseHint'
import { shiftCodeFor } from './shift-hand'

type Finger = 'Pinky' | 'Ring' | 'Middle' | 'Index' | 'Thumb'

const hands = [
  {
    title: 'Left hand',
    fingers: [
      ['Pinky', ['Q', 'A', 'Z', 'Shift']],
      ['Ring', ['W', 'S', 'X']],
      ['Middle', ['E', 'D', 'C']],
      ['Index', ['R', 'T', 'F', 'G', 'V', 'B']],
      ['Thumb', ['Space']],
    ],
  },
  {
    title: 'Right hand',
    fingers: [
      ['Pinky', ['P', 'Enter', 'Shift']],
      ['Ring', ['O', 'L']],
      ['Middle', ['I', 'K']],
      ['Index', ['Y', 'U', 'J', 'H', 'N', 'M']],
      ['Thumb', ['Space']],
    ],
  },
] as const

const specialKeyLabels = new Set(['Tab', 'Caps', 'Shift', 'Enter', 'Space'])

const fingerCodes: Record<'left' | 'right', Record<Finger, string[]>> = {
  left: {
    Pinky: ['Tab', 'CapsLock', 'ShiftLeft', 'KeyQ', 'KeyA', 'KeyZ'],
    Ring: ['KeyW', 'KeyS', 'KeyX'],
    Middle: ['KeyE', 'KeyD', 'KeyC'],
    Index: ['KeyR', 'KeyT', 'KeyF', 'KeyG', 'KeyV', 'KeyB'],
    Thumb: [],
  },
  right: {
    Pinky: [
      'ShiftRight',
      'Enter',
      'KeyP',
      'Semicolon',
      'Quote',
      'BracketLeft',
      'BracketRight',
      'Backslash',
      'Slash',
    ],
    Ring: ['KeyO', 'KeyL', 'Period'],
    Middle: ['KeyI', 'KeyK', 'Comma'],
    Index: ['KeyY', 'KeyU', 'KeyJ', 'KeyH', 'KeyN', 'KeyM'],
    Thumb: ['Space'],
  },
}

const FINGERS: Finger[] = ['Pinky', 'Ring', 'Middle', 'Index', 'Thumb']

interface FingerPlacementGuideProps {
  nextKey?: { code: string; shift: boolean }
  pressedCodes: ReadonlySet<string>
  hint?: string | null
  exerciseId?: string
}

function activeFingerFor(
  side: 'left' | 'right',
  nextKey?: FingerPlacementGuideProps['nextKey'],
) {
  return FINGERS.find(
    (finger) => nextKey && fingerCodes[side][finger].includes(nextKey.code),
  )
}

function HandSilhouette({
  side,
  nextKey,
  pressedCodes,
}: {
  side: 'left' | 'right'
  nextKey?: FingerPlacementGuideProps['nextKey']
  pressedCodes: ReadonlySet<string>
}) {
  const activeFinger = activeFingerFor(side, nextKey)
  const fingerMotion = (finger: Finger) => {
    const isHighlighted =
      finger === activeFinger ||
      (nextKey?.shift === true &&
        fingerCodes[side][finger].includes(shiftCodeFor(nextKey.code)))
    const isPressed = fingerCodes[side][finger].some((code) =>
      pressedCodes.has(code),
    )

    return {
      animate: {
        fill: isHighlighted ? 'var(--color-mint-400)' : 'var(--color-hand)',
        y: isPressed ? 4 : 0,
        scaleY: isPressed ? 0.94 : 1,
        opacity: isHighlighted && !isPressed ? [1, 0.84, 1] : 1,
      },
      transition: {
        fill: { duration: 0.18, ease: 'easeOut' as const },
        y: { type: 'spring' as const, stiffness: 500, damping: 25 },
        scaleY: { type: 'spring' as const, stiffness: 500, damping: 25 },
        opacity:
          isHighlighted && !isPressed
            ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' as const }
            : { duration: 0.18, ease: 'easeOut' as const },
      },
      style: {
        transformBox: 'fill-box' as const,
        transformOrigin: 'bottom center',
      },
    }
  }
  return (
    <div className="flex min-w-24 flex-col items-center gap-1.5">
      <svg
        viewBox="0 0 121 130"
        className="h-25 w-25"
        aria-label={`${side} hand finger guide`}
        role="img"
      >
        <g
          transform={
            side === 'right' ? 'translate(121 0) scale(-1 1)' : undefined
          }
        >
          <g transform="translate(4 4)">
            <path
              className="fill-hand"
              d="M17 67 H76 L79 82 L90 64 C94 57 100 55 105 59 C110 63 110 69 106 74 L81 106 C77 112 72 114 65 114 H43 C29 114 19 105 17 91 Z"
            />
            <motion.g {...fingerMotion('Thumb')}>
              <path d="M73 82 L90 61 C95 55 101 54 106 59 C111 63 110 69 106 74 L82 104 C79 108 73 107 70 102 L66 94 Z" />
            </motion.g>
            <motion.g {...fingerMotion('Pinky')}>
              <path d="M15 41 C15 36 18 33 22 33 C26 33 29 36 29 41 L31 79 L17 82 Z" />
            </motion.g>
            <motion.g {...fingerMotion('Ring')}>
              <path d="M30 27 C30 22 33 19 37 19 C41 19 44 22 44 27 L45 79 H31 Z" />
            </motion.g>
            <motion.g {...fingerMotion('Middle')}>
              <path d="M45 19 C45 14 48 11 52 11 C56 11 59 14 59 19 L60 79 H45 Z" />
            </motion.g>
            <motion.g {...fingerMotion('Index')}>
              <path d="M61 19 C61 14 64 11 68 11 C72 11 75 14 75 19 L76 79 H61 Z" />
            </motion.g>
          </g>
        </g>
      </svg>
      <p className="text-xs font-semibold text-muted">
        {side === 'left' ? 'Left Hand' : 'Right Hand'}
      </p>
      <p
        className={`rounded-full px-3 py-1 text-xs font-semibold ${activeFinger ? 'bg-mint-100 text-mint-900' : 'bg-lavender-100 text-subtle'}`}
      >
        {activeFinger ?? 'Ready'}
      </p>
    </div>
  )
}

export default function FingerPlacementGuide({
  nextKey,
  pressedCodes,
  hint,
  exerciseId,
}: FingerPlacementGuideProps) {
  return (
    <section
      className="relative mt-4 rounded-2xl bg-page-soft p-3 shadow-soft"
      aria-label="Finger placement guide"
    >
      <div className="flex items-start justify-center gap-12 sm:gap-24">
        <HandSilhouette
          side="left"
          nextKey={nextKey}
          pressedCodes={pressedCodes}
        />
        <HandSilhouette
          side="right"
          nextKey={nextKey}
          pressedCodes={pressedCodes}
        />
      </div>
      <ExerciseHint key={exerciseId} hint={hint ?? null} />
      <div className="group absolute right-3 top-3">
        <button
          type="button"
          aria-label="Show finger placement details"
          aria-describedby="finger-placement-tooltip"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-lavender-300 bg-surface text-lavender-600 shadow-sm transition hover:bg-lavender-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500"
        >
          <Info aria-hidden="true" size={15} />
        </button>
        <div
          id="finger-placement-tooltip"
          role="tooltip"
          className="pointer-events-none absolute right-0 top-9 z-10 grid w-[min(30rem,calc(100vw-1.5rem))] origin-top-right gap-3 rounded-2xl bg-card p-3 text-sm text-ink-muted opacity-0 shadow-popover transition group-hover:opacity-100 group-focus-within:opacity-100 sm:grid-cols-2 sm:p-4"
        >
          {hands.map((hand) => (
            <div
              key={hand.title}
              className="rounded-xl bg-lavender-50 p-3 shadow-card"
            >
              <p className="font-bold text-ink-soft">{hand.title}</p>
              <dl className="mt-2.5 space-y-2">
                {hand.fingers.map(([finger, keys]) => (
                  <div
                    key={finger}
                    className="grid grid-cols-[3.75rem_1fr] gap-2"
                  >
                    <dt className="pt-0.5 font-semibold text-coral-600">
                      {finger}
                    </dt>
                    <dd className="flex flex-wrap items-center gap-1 text-xs font-medium leading-5 text-ink-muted">
                      {keys.map((key) =>
                        specialKeyLabels.has(key) ? (
                          <span
                            key={key}
                            className="rounded-md bg-lavender-200 px-1.5 py-0.5 text-xs font-semibold leading-4 text-lavender-700"
                          >
                            {key}
                          </span>
                        ) : (
                          <span key={key}>{key}</span>
                        ),
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
