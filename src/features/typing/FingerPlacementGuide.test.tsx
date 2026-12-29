import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import FingerPlacementGuide from './FingerPlacementGuide'
import {
  updateWorkspacePreferences,
  WORKSPACE_DEFAULTS,
} from './workspace-preferences'

const guide = (code?: string, shift = false) => (
  <FingerPlacementGuide
    nextKey={code ? { code, shift } : undefined}
    pressedCodes={new Set()}
  />
)

describe('FingerPlacementGuide', () => {
  beforeEach(() => updateWorkspacePreferences(WORKSPACE_DEFAULTS))
  afterEach(() => localStorage.clear())

  it.each([
    ['KeyR', false, 'Left · Index', 'Right · Ready'],
    ['KeyP', false, 'Left · Ready', 'Right · Pinky'],
    ['Space', false, 'Left · Ready', 'Right · Thumb'],
    ['KeyQ', true, 'Left · Pinky', 'Right · Pinky on Shift'],
    ['KeyO', true, 'Left · Pinky on Shift', 'Right · Ring'],
  ])('names the finger for %s (Shift: %s)', (code, shift, left, right) => {
    render(guide(code, shift))
    expect(screen.getByTestId('left-hand')).toHaveTextContent(left)
    expect(screen.getByTestId('right-hand')).toHaveTextContent(right)
  })

  it('hides and shows from the same button', () => {
    render(guide('KeyR'))
    const toggle = screen.getByRole('button', { name: 'Hide hand guide' })
    fireEvent.click(toggle)
    expect(screen.queryByTestId('left-hand')).toBeNull()
    expect(toggle).toHaveAccessibleName('Show hand guide')
    fireEvent.click(toggle)
    expect(screen.getByTestId('left-hand')).toBeInTheDocument()
  })
})
