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
    hint="Curl your fingers"
  />
)

describe('FingerPlacementGuide', () => {
  beforeEach(() => updateWorkspacePreferences(WORKSPACE_DEFAULTS))
  afterEach(() => localStorage.clear())

  it.each([
    ['KeyR', false, 'Left index'],
    ['KeyP', false, 'Right pinky'],
    ['Space', false, 'Right thumb'],
    ['KeyQ', true, 'Left pinky + right pinky on Shift'],
    ['KeyO', true, 'Right ring + left pinky on Shift'],
  ])('names the finger for %s (Shift: %s)', (code, shift, text) => {
    render(guide(code, shift))
    expect(screen.getByTestId('next-finger')).toHaveTextContent(text)
  })

  it('hides and shows from the same button and keeps the hint', () => {
    render(guide('KeyR'))
    const toggle = screen.getByRole('button', { name: 'Hide hand guide' })
    fireEvent.click(toggle)
    expect(screen.queryByTestId('next-finger')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Show exercise hint' }),
    ).toBeInTheDocument()
    expect(toggle).toHaveAccessibleName('Show hand guide')
    fireEvent.click(toggle)
    expect(screen.getByTestId('next-finger')).toBeInTheDocument()
  })
})
