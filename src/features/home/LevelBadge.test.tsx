import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it } from 'vitest'
import {
  defaultUserProfile,
  expRequiredForNextLevel,
  progressionOf,
  type CyclePosition,
} from '../../domain/models/user-profile'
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
