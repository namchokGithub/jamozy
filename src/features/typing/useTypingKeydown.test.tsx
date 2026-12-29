import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { useTypingKeydown } from './useTypingKeydown'

function Page({
  onKeyPress,
  onOutsideClick = () => {},
  dialogOpen = false,
}: {
  onKeyPress: (code: string, shiftKey: boolean) => void
  onOutsideClick?: () => void
  dialogOpen?: boolean
}) {
  useTypingKeydown(onKeyPress)
  return (
    <>
      <input aria-label="Email" />
      <button onClick={onOutsideClick}>Lesson</button>
      <div data-typing-area tabIndex={-1} data-testid="area">
        <button>Virtual key</button>
      </div>
      {dialogOpen && <div role="dialog" />}
    </>
  )
}

describe('useTypingKeydown', () => {
  it('types when nothing else has focus', () => {
    const onKeyPress = vi.fn()
    render(<Page onKeyPress={onKeyPress} />)
    fireEvent.keyDown(document.body, { code: 'KeyR' })
    fireEvent.keyDown(document.body, { code: 'Space' })
    fireEvent.keyDown(document.body, { code: 'Slash', shiftKey: true })
    expect(onKeyPress.mock.calls).toEqual([
      ['KeyR', false],
      ['Space', false],
      ['Slash', true],
    ])
  })

  it('leaves text typed into a field alone', async () => {
    const onKeyPress = vi.fn()
    render(<Page onKeyPress={onKeyPress} />)
    const email = screen.getByLabelText('Email')
    await userEvent.type(email, 'rose one1')
    expect(email).toHaveValue('rose one1')
    expect(onKeyPress).not.toHaveBeenCalled()
  })

  it('ignores typing while a dialog is open', () => {
    const onKeyPress = vi.fn()
    render(<Page onKeyPress={onKeyPress} dialogOpen />)
    fireEvent.keyDown(document.body, { code: 'KeyR' })
    expect(onKeyPress).not.toHaveBeenCalled()
  })

  it('lets Space press a focused control outside the typing area', async () => {
    const onKeyPress = vi.fn()
    const onOutsideClick = vi.fn()
    render(<Page onKeyPress={onKeyPress} onOutsideClick={onOutsideClick} />)
    screen.getByText('Lesson').focus()
    await userEvent.keyboard(' ')
    expect(onOutsideClick).toHaveBeenCalledOnce()
    expect(onKeyPress).not.toHaveBeenCalled()
  })

  it('takes focus on the first letter, so the next Space types', async () => {
    const onKeyPress = vi.fn()
    const onOutsideClick = vi.fn()
    render(<Page onKeyPress={onKeyPress} onOutsideClick={onOutsideClick} />)
    screen.getByText('Lesson').focus()
    await userEvent.keyboard('r ')
    expect(screen.getByTestId('area')).toHaveFocus()
    expect(onKeyPress).toHaveBeenLastCalledWith('Space', false)
    expect(onOutsideClick).not.toHaveBeenCalled()
  })

  it('types Space from a virtual key and ignores shortcuts', () => {
    const onKeyPress = vi.fn()
    render(<Page onKeyPress={onKeyPress} />)
    const key = screen.getByText('Virtual key')
    fireEvent.keyDown(key, { code: 'Space' })
    fireEvent.keyDown(key, { code: 'KeyR', ctrlKey: true })
    expect(onKeyPress.mock.calls).toEqual([['Space', false]])
  })
})
