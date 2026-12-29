import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { HomePlayerData } from '../../application/get-home-player'
import type { HomeContent } from '../../domain/models/home-content'
import type { Progress } from '../../domain/models/progress'
import { SnackbarProvider } from '../../components/ui/SnackbarProvider'
import HomePlayer from './HomePlayer'
import {
  updateWorkspacePreferences,
  WORKSPACE_DEFAULTS,
} from '../typing/workspace-preferences'
import { useHomePlayerStore } from './home-player-store'
import { HomeServicesProvider, type HomeServices } from './home-services'

const { playSound, loadSound, unlockSound } = vi.hoisted(() => ({
  playSound: vi.fn(),
  loadSound: vi.fn(async () => undefined),
  unlockSound: vi.fn(async () => undefined),
}))
vi.mock('../../infrastructure/audio/keyboard-sound-player', () => ({
  keyboardSoundPlayer: {
    play: playSound,
    load: loadSound,
    unlock: unlockSound,
  },
}))

const exercise = (id: string, targetText: string) => ({
  id,
  targetText,
  romanization: null,
  meaningTh: '',
  meaningEn: '',
  difficulty: 'easy' as const,
  hint: null,
})

const content: HomeContent = {
  schemaVersion: 1,
  exportedAt: '2026-10-06T00:00:00.000Z',
  course: { id: 'home', title: 'Home', description: '' },
  units: [
    {
      id: 'u1',
      title: 'Basics',
      description: '',
      order: 0,
      lessons: [
        {
          id: 'l1',
          title: 'First',
          type: 'character',
          order: 0,
          exercises: [exercise('e1', 'ㄱ')],
        },
        {
          id: 'l2',
          title: 'Second',
          type: 'character',
          order: 1,
          exercises: [exercise('e2', 'ㄴ')],
        },
      ],
    },
    {
      id: 'u2',
      title: 'More',
      description: '',
      order: 1,
      lessons: [
        {
          id: 'l3',
          title: 'Third',
          type: 'character',
          order: 0,
          exercises: [exercise('e3', 'ㄷ')],
        },
      ],
    },
  ],
}

const completed = (lessonId: string): Progress => ({
  lessonId,
  status: 'completed',
  bestAccuracy: 100,
  bestSpeedWpm: 10,
  attempts: 1,
  lastAttemptAt: null,
  completedAt: new Date('2026-10-01'),
  completedExerciseIds: [],
})

function setup(
  overrides: Partial<HomePlayerData> = {},
  liveProgress: Promise<Progress[] | null> = Promise.resolve(null),
  settings: {
    soundEnabled: boolean
    keyboardSoundPack: 'turquoise' | 'mxblack' | 'mxblue'
  } = { soundEnabled: false, keyboardSoundPack: 'turquoise' },
) {
  const services: HomeServices = {
    recordExercise: vi.fn(),
    recordReplay: vi.fn(),
    saveResume: vi.fn(),
  }
  const data: HomePlayerData = {
    content,
    progress: [],
    pendingExerciseIds: {},
    resume: null,
    ...overrides,
  }
  const view = render(
    <SnackbarProvider>
      <HomeServicesProvider value={services}>
        <HomePlayer
          data={data}
          liveProgress={liveProgress}
          random={() => 0}
          settings={settings}
        />
      </HomeServicesProvider>
    </SnackbarProvider>,
  )
  return { services, view, data }
}

const type = (code: string) =>
  fireEvent.keyDown(window, { code, shiftKey: false })
const lessonCard = (lessonTitle: string) =>
  screen.getByRole('button', { name: new RegExp(lessonTitle) })

describe('HomePlayer', () => {
  afterEach(() => vi.unstubAllGlobals())
  beforeEach(() => {
    updateWorkspacePreferences(WORKSPACE_DEFAULTS)
    localStorage.clear()
    playSound.mockClear()
    useHomePlayerStore.setState({
      session: null,
      lesson: null,
      unitId: null,
      selectedUnitId: null,
      isReplay: false,
      exercises: [],
    })
  })

  it('plays a virtual key with the saved Home sound settings', async () => {
    setup({}, Promise.resolve(null), {
      soundEnabled: true,
      keyboardSoundPack: 'mxblue',
    })
    await waitFor(() =>
      expect(useHomePlayerStore.getState().session?.status).toBe('typing'),
    )

    fireEvent.click(screen.getByRole('button', { name: 'r' }))

    expect(playSound).toHaveBeenCalledWith('press/GENERIC_R2')
  })

  it('leaves letters typed into another field on the page alone', () => {
    setup()
    const field = document.body.appendChild(document.createElement('input'))
    // fireEvent returns false when a handler blocked the browser's default.
    expect(fireEvent.keyDown(field, { code: 'KeyR' })).toBe(true)
    const typing = useHomePlayerStore.getState().session?.currentSession
    expect(typing).toMatchObject({ keyIndex: 0, mistakes: [] })
    field.remove()
  })

  it('opens a unit and plays the lesson chosen from it', () => {
    setup()
    const unit = screen.getByRole('button', { name: /^More/ })
    expect(unit).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(unit)
    expect(unit).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(lessonCard('Third'))

    expect(useHomePlayerStore.getState().lesson?.id).toBe('l3')
    expect(lessonCard('Third')).toHaveAttribute('aria-current', 'true')
  })

  it('hides and shows the lesson list without restarting the session', () => {
    setup()
    const session = useHomePlayerStore.getState().session

    fireEvent.click(screen.getByRole('button', { name: 'Hide lesson list' }))
    expect(screen.queryByRole('button', { name: /First/ })).toBeNull()
    const show = screen.getByRole('button', { name: 'Show lesson list' })
    expect(show).toHaveFocus()
    fireEvent.click(show)

    expect(lessonCard('First')).toBeInTheDocument()
    expect(useHomePlayerStore.getState().session).toBe(session)
  })

  it('hides the lesson list in Focus Mode without restarting the session', () => {
    setup()
    const session = useHomePlayerStore.getState().session
    fireEvent.click(screen.getByRole('button', { name: 'Enter focus mode' }))
    expect(screen.queryByRole('button', { name: /First/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /lesson list/ })).toBeNull()

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' })

    expect(lessonCard('First')).toBeInTheDocument()
    expect(useHomePlayerStore.getState().session).toBe(session)
  })

  it('chooses lessons from a sheet on small screens', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    setup()
    fireEvent.click(screen.getByRole('button', { name: /Basics · First/ }))
    const sheet = screen.getByRole('dialog', { name: 'Choose a lesson' })

    fireEvent.click(within(sheet).getByRole('button', { name: /Second/ }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(useHomePlayerStore.getState().lesson?.id).toBe('l2')
  })

  it('opens the resume lesson and saves it as the resume point', async () => {
    const { services } = setup({ resume: { unitId: 'u1', lessonId: 'l2' } })

    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l2'),
    )
    expect(services.saveResume).toHaveBeenCalledWith({
      unitId: 'u1',
      lessonId: 'l2',
    })
  })

  it('records each exercise in the background and counts it at once', async () => {
    const { services } = setup()
    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l1'),
    )

    type('KeyR')

    expect(services.recordExercise).toHaveBeenCalledWith({
      lesson: content.units[0].lessons[0],
      result: expect.objectContaining({ exerciseId: 'e1' }),
    })
    expect(
      within(lessonCard('First')).getByText(/^1\s*\/\s*1$/),
    ).toBeInTheDocument()
  })

  it('moves to the next lesson when a session ends, with a top notification', async () => {
    const { services } = setup()
    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l1'),
    )

    type('KeyR')

    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l2'),
    )
    expect(services.saveResume).toHaveBeenLastCalledWith({
      unitId: 'u1',
      lessonId: 'l2',
    })
    const notification = screen.getByRole('status')
    expect(notification).toHaveTextContent('Next: Second')
    expect(notification.parentElement).toHaveClass('top-5')
    expect(services.recordReplay).not.toHaveBeenCalled()
  })

  it('crosses into the next unit and loops to the first lesson after the last one', async () => {
    setup({ resume: { unitId: 'u1', lessonId: 'l2' } })
    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l2'),
    )

    type('KeyS')
    await waitFor(() => expect(useHomePlayerStore.getState().unitId).toBe('u2'))
    type('KeyE')

    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l1'),
    )
    expect(useHomePlayerStore.getState().unitId).toBe('u1')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Starting again: First',
    )
  })

  it('submits a replay only for a lesson that was already completed', async () => {
    const { services } = setup({ progress: [completed('l1')] })
    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l1'),
    )

    type('KeyR')

    expect(services.recordReplay).toHaveBeenCalledWith({
      lessonId: 'l1',
      lessonType: 'character',
      difficulties: ['easy'],
      totals: expect.objectContaining({
        exercisesAttempted: 1,
        acceptedKeystrokes: 1,
      }),
    })
  })

  it('applies live Progress without restarting the session', async () => {
    let resolveLive: (progress: Progress[]) => void = () => {}
    const live = new Promise<Progress[]>((resolve) => {
      resolveLive = resolve
    })
    setup({ resume: { unitId: 'u1', lessonId: 'l1' } }, live)
    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l1'),
    )
    const session = useHomePlayerStore.getState().session

    await act(async () => resolveLive([completed('l2')]))

    expect(
      within(lessonCard('Second')).getByText(/^1\s*\/\s*1$/),
    ).toBeInTheDocument()
    expect(useHomePlayerStore.getState().session).toBe(session)
  })

  it('ignores new loader data after mount', async () => {
    const { view, services } = setup()
    await waitFor(() =>
      expect(useHomePlayerStore.getState().lesson?.id).toBe('l1'),
    )
    const session = useHomePlayerStore.getState().session

    view.rerender(
      <SnackbarProvider>
        <HomeServicesProvider value={services}>
          <HomePlayer
            settings={{ soundEnabled: false, keyboardSoundPack: 'turquoise' }}
            data={{
              content,
              progress: [],
              pendingExerciseIds: {},
              resume: { unitId: 'u2', lessonId: 'l3' },
            }}
            liveProgress={Promise.resolve(null)}
          />
        </HomeServicesProvider>
      </SnackbarProvider>,
    )

    expect(useHomePlayerStore.getState().session).toBe(session)
  })

  it('never shows a session left in the store by an earlier visit', async () => {
    useHomePlayerStore
      .getState()
      .startLesson('u1', content.units[0].lessons[0], { isReplay: false })
    const services: HomeServices = {
      recordExercise: vi.fn(),
      recordReplay: vi.fn(),
      saveResume: vi.fn(),
    }

    render(
      <HomeServicesProvider value={services}>
        <HomePlayer
          settings={{ soundEnabled: false, keyboardSoundPack: 'turquoise' }}
          data={{
            content: { ...content, units: [] },
            progress: [],
            pendingExerciseIds: {},
            resume: null,
          }}
          liveProgress={Promise.resolve(null)}
        />
      </HomeServicesProvider>,
    )

    expect(
      screen.getByText('New lessons are on their way.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })
})
