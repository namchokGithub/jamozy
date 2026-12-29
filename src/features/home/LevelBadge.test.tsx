import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import {
  defaultUserProfile,
  expRequiredForNextLevel,
  progressionOf,
  type CyclePosition,
} from '../../domain/models/user-profile'
import { SnackbarProvider } from '../../components/ui/SnackbarProvider'
import { confirmProgression } from './confirmed-progression'
import LevelBadge from './LevelBadge'

const badge = (userId: string, loaded: CyclePosition) => (
  <MemoryRouter>
    <LevelBadge userId={userId} loaded={loaded} />
  </MemoryRouter>
)
const name = () => screen.getByRole('link').getAttribute('aria-label')
const position = (currentExp: number, rebirthCount = 0) => ({
  currentExp,
  rebirthCount,
})

it('starts a new learner at level 1 and links to Profile', () => {
  const profile = defaultUserProfile('new', new Date())
  render(badge('new', progressionOf(profile)))
  expect(name()).toBe('Level 1, 0 / 50 EXP')
  expect(screen.getByRole('link')).toHaveAttribute('href', '/profile')
})

it('reads a legacy profile that has only total EXP', () => {
  const profile = { ...defaultUserProfile('legacy', new Date()), exp: 60 }
  delete profile.progression
  render(badge('legacy', progressionOf(profile)))
  expect(name()).toBe(`Level 2, 10 / ${expRequiredForNextLevel(2)} EXP`)
})

it('uses the EXP needs of the current rebirth', () => {
  render(badge('reborn', position(0, 2)))
  expect(name()).toBe(`Level 1, 0 / ${expRequiredForNextLevel(1, 2)} EXP`)
})

it('crosses a level once when the same save is confirmed twice', () => {
  render(badge('crossing', position(45)))
  const after = `Level 2, 5 / ${expRequiredForNextLevel(2)} EXP`
  act(() => confirmProgression('crossing', position(55)))
  expect(name()).toBe(after)
  act(() => confirmProgression('crossing', position(55)))
  expect(name()).toBe(after)
})

it('announces a level reached on this page once, without a dialog', () => {
  render(<SnackbarProvider>{badge('notice', position(45))}</SnackbarProvider>)
  expect(screen.queryByRole('status')).toBeNull()
  act(() => confirmProgression('notice', position(48)))
  expect(screen.queryByRole('status')).toBeNull()
  act(() => confirmProgression('notice', position(55)))
  expect(screen.getByRole('status')).toHaveTextContent(
    'Level up! You reached level 2.',
  )
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /Dismiss/ }))
  act(() => confirmProgression('notice', position(60)))
  expect(screen.queryByRole('status')).toBeNull()
})

it('does not announce a rebirth', () => {
  const page = (loaded: CyclePosition) => (
    <SnackbarProvider>{badge('rebirth', loaded)}</SnackbarProvider>
  )
  const { rerender } = render(page(position(10)))
  rerender(page(position(500, 1)))
  expect(screen.queryByRole('status')).toBeNull()
})

it('never steps back to an older position, but follows a rebirth', () => {
  confirmProgression('order', position(40))
  const { rerender } = render(badge('order', position(20)))
  expect(name()).toBe('Level 1, 40 / 50 EXP')
  rerender(badge('order', position(0, 1)))
  expect(name()).toContain('Level 1, 0 /')
})

it("ignores another learner's save", () => {
  render(badge('account', position(10)))
  act(() => confirmProgression('guest', position(49)))
  expect(name()).toBe('Level 1, 10 / 50 EXP')
})
