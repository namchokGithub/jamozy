import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Modal } from '../../components/ui/Modal'
import FocusModeButton from './FocusModeButton'
import FingerPlacementGuide from './FingerPlacementGuide'
import {
  updateWorkspacePreferences,
  WORKSPACE_DEFAULTS,
} from './workspace-preferences'

const isFocused = () => 'focusMode' in document.documentElement.dataset
const pressEscape = () => fireEvent.keyDown(document.body, { key: 'Escape' })
const enter = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Enter focus mode' }))

describe('FocusModeButton', () => {
  beforeEach(() => updateWorkspacePreferences(WORKSPACE_DEFAULTS))
  afterEach(() => localStorage.clear())

  it('enters by button and leaves by button or Esc', () => {
    render(<FocusModeButton />)
    enter()
    expect(isFocused()).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Exit focus mode' }))
    expect(isFocused()).toBe(false)
    enter()
    pressEscape()
    expect(isFocused()).toBe(false)
  })

  it('shows the page again when the typing session is gone', () => {
    const { unmount } = render(<FocusModeButton />)
    enter()
    unmount()
    expect(isFocused()).toBe(false)
  })

  it('gives Esc to an open dialog first', () => {
    const ui = (open: boolean) => (
      <>
        <FocusModeButton />
        <Modal open={open} title="Dialog" onClose={() => rerender(ui(false))} />
      </>
    )
    const { rerender } = render(ui(false))
    enter()
    rerender(ui(true))
    pressEscape()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(isFocused()).toBe(true)
    pressEscape()
    expect(isFocused()).toBe(false)
  })

  it.each(['before', 'after'])(
    'gives Esc to a finger chart opened %s Focus Mode first',
    (order) => {
      render(
        <>
          <FocusModeButton />
          <FingerPlacementGuide pressedCodes={new Set()} />
        </>,
      )
      const chart = screen.getByRole('button', { name: 'Finger chart' })
      if (order === 'after') enter()
      fireEvent.click(chart)
      if (order === 'before') enter()
      pressEscape()
      expect(chart).toHaveAttribute('aria-expanded', 'false')
      expect(isFocused()).toBe(true)
      pressEscape()
      expect(isFocused()).toBe(false)
    },
  )
})
