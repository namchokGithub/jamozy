import { useEffect, useId, useState } from 'react'
import { Hand, Info, X } from 'lucide-react'
import { shiftCodeFor } from './shift-hand'
import {
  updateWorkspacePreferences,
  useWorkspacePreferences,
} from './workspace-preferences'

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
}

function activeFingerFor(
  side: 'left' | 'right',
  nextKey?: FingerPlacementGuideProps['nextKey'],
) {
  return FINGERS.find(
    (finger) => nextKey && fingerCodes[side][finger].includes(nextKey.code),
  )
}

/** What one hand does next, such as "Index", "Pinky on Shift", or "Ready". */
function handTask(
  side: 'left' | 'right',
  nextKey: FingerPlacementGuideProps['nextKey'],
) {
  const finger = activeFingerFor(side, nextKey)
  if (finger) return finger
  const shiftFinger =
    nextKey?.shift &&
    activeFingerFor(side, { code: shiftCodeFor(nextKey.code), shift: false })
  return shiftFinger ? `${shiftFinger} on Shift` : 'Ready'
}

const FINGER_PATHS: [Finger, string][] = [
  [
    'Thumb',
    'M73 82 L90 61 C95 55 101 54 106 59 C111 63 110 69 106 74 L82 104 C79 108 73 107 70 102 L66 94 Z',
  ],
  ['Pinky', 'M15 41 C15 36 18 33 22 33 C26 33 29 36 29 41 L31 79 L17 82 Z'],
  ['Ring', 'M30 27 C30 22 33 19 37 19 C41 19 44 22 44 27 L45 79 H31 Z'],
  ['Middle', 'M45 19 C45 14 48 11 52 11 C56 11 59 14 59 19 L60 79 H45 Z'],
  ['Index', 'M61 19 C61 14 64 11 68 11 C72 11 75 14 75 19 L76 79 H61 Z'],
]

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
  return (
    <svg
      viewBox="0 0 121 130"
      className="h-11 w-11 shrink-0"
      aria-hidden="true"
    >
      <g
        transform={
          side === 'right' ? 'translate(121 0) scale(-1 1)' : undefined
        }
      >
        <g transform="translate(4 8)">
          <path
            className="fill-hand"
            d="M17 67 H76 L79 82 L90 64 C94 57 100 55 105 59 C110 63 110 69 106 74 L81 106 C77 112 72 114 65 114 H43 C29 114 19 105 17 91 Z"
          />
          {FINGER_PATHS.map(([finger, d]) => {
            const codes = fingerCodes[side][finger]
            const isNext =
              finger === activeFinger ||
              (nextKey?.shift === true &&
                codes.includes(shiftCodeFor(nextKey.code)))
            const isPressed = codes.some((code) => pressedCodes.has(code))
            return (
              <path
                key={finger}
                d={d}
                // Shape as well as color marks the finger: it stands taller.
                className={`transition-transform duration-100 motion-reduce:transition-none ${isNext ? 'fill-mint-600' : 'fill-hand'} ${isPressed ? 'translate-y-1' : isNext ? '-translate-y-2.5' : ''}`}
              />
            )
          })}
        </g>
      </g>
    </svg>
  )
}

/** Which finger types which key. Opens on hover, focus, or click. */
function FingerChart() {
  const [open, setOpen] = useState(false)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Esc closes the chart only, not Focus Mode behind it.
      event.stopImmediatePropagation()
      setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open])

  return (
    <div className="group relative" onBlur={() => setOpen(false)}>
      <button
        type="button"
        aria-label="Finger chart"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={stripButtonClass}
      >
        <Info aria-hidden="true" size={17} />
      </button>
      <div
        id={id}
        data-open-popover={open || undefined}
        className={`pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 grid -translate-x-1/2 w-[min(30rem,calc(100vw-1.5rem))] gap-3 rounded-2xl bg-card p-3 text-sm text-ink-muted shadow-popover transition-opacity group-hover:visible group-hover:opacity-100 sm:grid-cols-2 sm:p-4 ${open ? 'visible opacity-100' : 'invisible opacity-0'}`}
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
  )
}

const stripButtonClass =
  'flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-sand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500'

function HandStatus({
  side,
  nextKey,
  pressedCodes,
}: {
  side: 'left' | 'right'
  nextKey: FingerPlacementGuideProps['nextKey']
  pressedCodes: ReadonlySet<string>
}) {
  const task = handTask(side, nextKey)
  return (
    <div
      className={`flex min-w-0 flex-1 items-center gap-3 ${side === 'right' ? 'flex-row-reverse' : ''}`}
    >
      <HandSilhouette
        side={side}
        nextKey={nextKey}
        pressedCodes={pressedCodes}
      />
      <p
        data-testid={`${side}-hand`}
        className={`truncate text-sm font-semibold ${task === 'Ready' ? 'text-subtle' : 'text-mint-700'}`}
      >
        {side === 'left' ? 'Left' : 'Right'} · {task}
      </p>
    </div>
  )
}

/**
 * One low row under the keyboard: a hand and its next finger at each edge, and
 * the controls on the center line. Hiding it leaves a button to bring it back.
 */
export default function FingerPlacementGuide({
  nextKey,
  pressedCodes,
}: FingerPlacementGuideProps) {
  const { handGuideOpen } = useWorkspacePreferences()
  return (
    <section
      className={`flex items-center justify-center gap-3 px-4 ${handGuideOpen ? 'h-14 rounded-2xl bg-page-soft' : 'h-11'}`}
      aria-label="Hand guide"
    >
      {handGuideOpen && (
        <HandStatus side="left" nextKey={nextKey} pressedCodes={pressedCodes} />
      )}
      <div className="flex shrink-0 items-center gap-2">
        {handGuideOpen && <FingerChart />}
        {/* The same button both ways, so keyboard focus stays on it. */}
        <button
          type="button"
          aria-label={handGuideOpen ? 'Hide hand guide' : 'Show hand guide'}
          aria-expanded={handGuideOpen}
          onClick={() =>
            updateWorkspacePreferences({ handGuideOpen: !handGuideOpen })
          }
          className={
            handGuideOpen
              ? stripButtonClass
              : 'flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink-muted transition-colors hover:bg-sand focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500'
          }
        >
          {handGuideOpen ? (
            <X aria-hidden="true" size={17} />
          ) : (
            <>
              <Hand aria-hidden="true" size={15} />
              Show hand guide
            </>
          )}
        </button>
      </div>
      {handGuideOpen && (
        <HandStatus
          side="right"
          nextKey={nextKey}
          pressedCodes={pressedCodes}
        />
      )}
    </section>
  )
}
