import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import ProfilePage from './ProfilePage'
import type {
  PeriodKey,
  ProfileStats,
} from '../../application/get-profile-stats'
import type { ProfileSummary } from '../../application/get-profile-summary'
import {
  emptyPeriodStats,
  emptyPlayerStats,
  type PeriodStats,
} from '../../domain/models/player-stats'
import { emptySessionAggregate } from '../../domain/models/session-aggregate'

function makeSummary(overrides: Partial<ProfileSummary> = {}): ProfileSummary {
  return {
    exp: 250,
    level: 3,
    expIntoLevel: 85,
    expToNextLevel: 187,
    stats: {
      lessonsCompleted: 12,
      wordsPracticed: 84,
      averageAccuracy: 98.68421,
      bestAccuracy: 100,
      averageSpeedWpm: 23.84729,
      totalTypingTimeSeconds: 3665,
    },
    sessionAggregate: emptySessionAggregate(),
    playerStats: emptyPlayerStats(),
    timeZone: 'Asia/Bangkok',
    ...overrides,
  }
}

// A brand-new learner; each test overrides only the stats it reads.
function makeStats(overrides: Partial<ProfileStats> = {}): ProfileStats {
  return {
    streak: { current: 0, longest: 0 },
    periods: makePeriods({}),
    playerStats: emptyPlayerStats(),
    jamo: {
      mostPracticed: null,
      mostMistyped: null,
      weakest: null,
      strongest: null,
    },
    lessons: { bestAccuracy: null, mostReplayed: null },
    ...overrides,
  }
}

function makePeriods(
  periods: Partial<Record<PeriodKey, Partial<PeriodStats>>>,
): ProfileStats['periods'] {
  const period = (key: PeriodKey) => ({
    ...emptyPeriodStats(),
    ...periods[key],
  })
  return {
    lifetime: period('lifetime'),
    today: period('today'),
    week: period('week'),
    month: period('month'),
    year: period('year'),
  }
}

function renderPage(summary: ProfileSummary, stats = makeStats()) {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        Component: ProfilePage,
        loader: async () => ({ summary, stats }),
      },
    ],
    { initialEntries: ['/'] },
  )
  return render(<RouterProvider router={router} />)
}

/** The value cell that a screen reader pairs with `label` inside `region`. */
function valueOf(region: HTMLElement, label: string) {
  return within(region).getByText(label).closest('div')!
}

const periodPanel = () => screen.findByRole('tabpanel')
const region = (name: string) => screen.findByRole('region', { name })

describe('ProfilePage', () => {
  it('renders level, partial EXP progress, and all six stats', async () => {
    renderPage(makeSummary())

    expect(await screen.findByText('Level 3')).toBeInTheDocument()
    expect(screen.getByText('85 / 187 EXP')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('84')).toBeInTheDocument()
    expect(screen.getByText('99%')).toBeInTheDocument()
    expect(screen.getByText('100%')).toBeInTheDocument()
    expect(screen.getByText('24 WPM')).toBeInTheDocument()
    expect(screen.getByText('1h 1m')).toBeInTheDocument()
  })

  it('links back to the course list', async () => {
    renderPage(makeSummary())

    expect(await screen.findByRole('link', { name: 'Home' })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('rounds fractional accuracy/speed stats for display without rescaling them', async () => {
    renderPage(
      makeSummary({
        stats: {
          lessonsCompleted: 3,
          wordsPracticed: 9,
          averageAccuracy: 33.33333,
          bestAccuracy: 66.66667,
          averageSpeedWpm: 9.99,
          totalTypingTimeSeconds: 60,
        },
      }),
    )

    expect(await screen.findByText('33%')).toBeInTheDocument()
    expect(screen.getByText('67%')).toBeInTheDocument()
    expect(screen.getByText('10 WPM')).toBeInTheDocument()
  })

  it('renders an EXP progress bar reflecting progress into the current level', async () => {
    renderPage(makeSummary())

    const progressbar = (await screen.findByRole(
      'progressbar',
    )) as HTMLProgressElement
    expect(progressbar.value).toBe(85)
    expect(progressbar.max).toBe(187)
  })

  it('renders zeroed stats for a brand-new user without NaN or blank values', async () => {
    renderPage(
      makeSummary({
        exp: 0,
        level: 1,
        expIntoLevel: 0,
        expToNextLevel: 50,
        stats: {
          lessonsCompleted: 0,
          wordsPracticed: 0,
          averageAccuracy: 0,
          bestAccuracy: 0,
          averageSpeedWpm: 0,
          totalTypingTimeSeconds: 0,
        },
      }),
    )

    expect(await screen.findByText('Level 1')).toBeInTheDocument()
    expect(screen.getByText('0 / 50 EXP')).toBeInTheDocument()
    expect(screen.getAllByText('0%')).toHaveLength(2)
    expect(screen.getByText('0 WPM')).toBeInTheDocument()
    expect(screen.getByText('0 min')).toBeInTheDocument()
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument()
    expect(screen.queryByText('undefined')).not.toBeInTheDocument()
  })
  it('shows Lifetime by default and switches to Week on tab click', async () => {
    renderPage(
      makeSummary(),
      makeStats({
        periods: makePeriods({
          lifetime: { expEarned: 9000 },
          week: { expEarned: 3 },
        }),
      }),
    )

    expect(
      await screen.findByRole('tab', { name: 'Lifetime' }),
    ).toHaveAttribute('aria-selected', 'true')
    expect(valueOf(await periodPanel(), 'EXP earned')).toHaveTextContent('9K')

    await userEvent.click(screen.getByRole('tab', { name: 'Week' }))

    expect(screen.getByRole('tab', { name: 'Week' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tab', { name: 'Lifetime' })).toHaveAttribute(
      'aria-selected',
      'false',
    )
    const week = screen.getByRole('tabpanel', { name: 'Week' })
    expect(within(week).getByText('3')).toBeInTheDocument()
    expect(within(week).queryByText('9K')).not.toBeInTheDocument()
  })

  it('moves between tabs with the arrow, Home, and End keys', async () => {
    renderPage(makeSummary())
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Lifetime' }))

    for (const [key, name] of [
      ['{ArrowRight}', 'Today'],
      ['{End}', 'Year'],
      ['{ArrowRight}', 'Lifetime'],
      ['{ArrowLeft}', 'Year'],
      ['{Home}', 'Lifetime'],
    ]) {
      await user.keyboard(key)
      const tab = screen.getByRole('tab', { name })
      expect(tab).toHaveFocus()
      expect(tab).toHaveAttribute('aria-selected', 'true')
    }
  })

  it('leaves browser shortcuts such as Alt+ArrowLeft alone', async () => {
    renderPage(makeSummary())
    const user = userEvent.setup()
    await user.click(await screen.findByRole('tab', { name: 'Today' }))

    await user.keyboard('{Alt>}{ArrowLeft}{/Alt}')

    expect(screen.getByRole('tab', { name: 'Today' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it.each([
    ['Lifetime', 'No practice yet'],
    ['Today', 'No practice yet today'],
    ['Week', 'No practice yet this week'],
    ['Month', 'No practice yet this month'],
    ['Year', 'No practice yet this year'],
  ])(
    'replaces the metrics with one line when %s has no practice',
    async (tab, line) => {
      renderPage(makeSummary())
      await userEvent.click(await screen.findByRole('tab', { name: tab }))

      const panel = within(await periodPanel())
      expect(panel.getByText(line)).toBeInTheDocument()
      expect(
        panel.getByRole('link', { name: 'Start practicing' }),
      ).toHaveAttribute('href', '/')
      expect(panel.queryByText('EXP earned')).not.toBeInTheDocument()
    },
  )

  it('computes accuracy over all keystrokes and speed over learning time', async () => {
    renderPage(
      makeSummary(),
      makeStats({
        periods: makePeriods({
          lifetime: {
            correctKeystrokes: 500,
            incorrectKeystrokes: 125,
            learningSeconds: 300,
            typingSeconds: 10,
          },
        }),
      }),
    )

    const panel = await periodPanel()
    expect(valueOf(panel, 'Accuracy')).toHaveTextContent('80%')
    expect(valueOf(panel, 'Speed')).toHaveTextContent('20 WPM')
  })

  it('shows a dash for accuracy and speed that have nothing to measure', async () => {
    renderPage(
      makeSummary(),
      makeStats({ periods: makePeriods({ lifetime: { expEarned: 5 } }) }),
    )

    const panel = within(await periodPanel())
    expect(panel.getAllByText('—')).toHaveLength(2)
    expect(panel.queryByText(/NaN|Infinity/)).not.toBeInTheDocument()
  })

  it('mentions replays only when the period has some', async () => {
    renderPage(
      makeSummary(),
      makeStats({
        periods: makePeriods({
          lifetime: { lessonsCompleted: 1234, lessonsReplayed: 5 },
          today: { lessonsCompleted: 2 },
        }),
      }),
    )

    const lifetime = valueOf(await periodPanel(), 'Lessons played')
    expect(lifetime).toHaveTextContent('1,234')
    expect(lifetime).toHaveTextContent('incl. 5 replays')

    await userEvent.click(screen.getByRole('tab', { name: 'Today' }))
    expect(
      valueOf(await periodPanel(), 'Lessons played'),
    ).not.toHaveTextContent('incl.')
  })

  it('shows the current and longest day streak', async () => {
    renderPage(
      makeSummary(),
      makeStats({ streak: { current: 5, longest: 14 } }),
    )

    expect(await screen.findByText('5 day streak')).toBeInTheDocument()
    expect(screen.getByText('Longest 14')).toBeInTheDocument()
  })

  it('shows records with readable dates', async () => {
    renderPage(
      makeSummary(),
      makeStats({
        playerStats: {
          ...emptyPlayerStats(),
          activeDays: 21,
          perfectStreak: { current: 4, longest: 17 },
          records: {
            mostExpDay: { value: 1200, period: '2026-10-12' },
            mostExpMonth: { value: 8000, period: '2026-10' },
            mostLessonsDay: null,
          },
        },
      }),
    )

    const records = await region('Records')
    expect(valueOf(records, 'Perfect streak')).toHaveTextContent('4 / best 17')
    expect(valueOf(records, 'Active days')).toHaveTextContent('21')
    expect(valueOf(records, 'Most EXP in a day')).toHaveTextContent(
      '1.2K EXP · Oct 12, 2026',
    )
    expect(valueOf(records, 'Most EXP in a month')).toHaveTextContent(
      '8K EXP · Oct 2026',
    )
    expect(valueOf(records, 'Most lessons in a day')).toHaveTextContent('—')
  })

  it.each([
    { mistakeRate: 0.2, shown: '80% recent accuracy', linked: true },
    { mistakeRate: 0.104, shown: '90% recent accuracy', linked: false },
  ])(
    'at $shown, the weakest jamo links to practice: $linked',
    async ({ mistakeRate, shown, linked }) => {
      const weakest = { jamo: 'ㄱ', attempts: 40, rejected: 8, mistakeRate }
      renderPage(
        makeSummary(),
        makeStats({
          jamo: {
            mostPracticed: weakest,
            mostMistyped: weakest,
            weakest,
            strongest: weakest,
          },
        }),
      )

      const jamo = await region('Jamo rankings')
      expect(valueOf(jamo, 'Weakest')).toHaveTextContent(shown)
      expect(valueOf(jamo, 'Most practiced')).toHaveTextContent('40 attempts')
      expect(valueOf(jamo, 'Most mistyped')).toHaveTextContent('8 mistakes')
      const links = within(jamo).queryAllByRole('link')
      expect(links.map((link) => link.getAttribute('href'))).toEqual(
        linked ? ['/review/weak-jamo?jamo=%E3%84%B1'] : [],
      )
      if (linked) expect(links[0]).toHaveAccessibleName('Practice ㄱ')
    },
  )

  it('names the best and most replayed lessons', async () => {
    renderPage(
      makeSummary(),
      makeStats({
        lessons: {
          bestAccuracy: {
            lessonId: 'a',
            title: 'First vowels',
            bestAccuracy: 97.6,
          },
          mostReplayed: { lessonId: 'b', title: 'Greetings', replays: 1 },
        },
      }),
    )

    const lessons = await region('Lesson rankings')
    const best = valueOf(lessons, 'Best accuracy')
    expect(best).toHaveTextContent('First vowels')
    expect(best).toHaveTextContent('98%')
    const replayed = valueOf(lessons, 'Most replayed')
    expect(replayed).toHaveTextContent('Greetings')
    expect(replayed).toHaveTextContent(/1 replay$/)
  })

  it('tells a brand-new learner how to fill the rankings', async () => {
    renderPage(makeSummary())

    expect(await screen.findByText('Start a streak today')).toBeInTheDocument()
    const jamo = await region('Jamo rankings')
    expect(within(jamo).getAllByText('Not yet')).toHaveLength(2)
    expect(within(jamo).getAllByText('Practice more')).toHaveLength(2)
    expect(
      within(jamo).getAllByText('Ranks start at 20 attempts'),
    ).toHaveLength(2)
    const lessons = await region('Lesson rankings')
    expect(
      within(lessons).getByText('Complete a lesson to see this'),
    ).toBeInTheDocument()
    expect(
      within(lessons).getByText('Replay a lesson to see this'),
    ).toBeInTheDocument()
  })

  it('no longer renders Since tracking began', async () => {
    renderPage(
      makeSummary({
        sessionAggregate: { ...emptySessionAggregate(), exercisesAttempted: 3 },
      }),
    )

    expect(await screen.findByText('Level 3')).toBeInTheDocument()
    expect(screen.queryByText('Since tracking began')).not.toBeInTheDocument()
  })
})
