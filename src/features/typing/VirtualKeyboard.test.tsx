import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import VirtualKeyboard from './VirtualKeyboard'

describe('VirtualKeyboard', () => {
  it('marks the key matching nextKey.code as the target', () => {
    render(
      <VirtualKeyboard
        nextKey={{ code: 'KeyR', shift: false }}
        showEnglishKeys
        opacity={1}
      />,
    )
    expect(screen.getByLabelText('r')).toHaveAttribute('data-state', 'target')
  })

  it('marks no key as the target when nextKey is undefined', () => {
    render(<VirtualKeyboard showEnglishKeys opacity={1} />)
    expect(screen.getByLabelText('r')).not.toHaveAttribute(
      'data-state',
      'target',
    )
  })

  it('keeps the desktop key labels when mobileStyle is off', () => {
    render(<VirtualKeyboard showEnglishKeys opacity={1} />)
    expect(screen.getByLabelText('Tab')).toHaveTextContent(/^Tab$/)
    expect(screen.getByLabelText('q')).toHaveTextContent(/^ㅃㅂq$/)
  })

  it('adds a phone-style label set when mobileStyle is on', () => {
    render(<VirtualKeyboard showEnglishKeys opacity={1} mobileStyle />)
    expect(screen.getByLabelText('Tab')).toHaveTextContent(/^⇥Tab$/)
    expect(screen.getByLabelText('q')).toHaveTextContent(/^ㅃㅂㅂq$/)
  })

  it('shows shifted jamo on the phone-style label when Shift is needed', () => {
    render(
      <VirtualKeyboard
        nextKey={{ code: 'KeyQ', shift: true }}
        showEnglishKeys
        opacity={1}
        mobileStyle
      />,
    )
    expect(screen.getByLabelText('q')).toHaveTextContent(/^ㅃㅃㅂq$/)
  })

  it('hides English key labels when showEnglishKeys is false', () => {
    render(<VirtualKeyboard showEnglishKeys={false} opacity={1} />)

    expect(screen.queryByText('r')).not.toBeInTheDocument()
  })

  it('applies an opacity of zero to the keyboard guide', () => {
    render(<VirtualKeyboard showEnglishKeys opacity={0} />)

    expect(screen.getByLabelText('Virtual Korean keyboard')).toHaveStyle({
      opacity: '0',
    })
  })

  it('sends a touched jamo key through the supplied physical-key callback', () => {
    const onKeyPress = vi.fn()
    render(
      <VirtualKeyboard showEnglishKeys opacity={1} onKeyPress={onKeyPress} />,
    )

    fireEvent.click(screen.getByLabelText('r'))

    expect(onKeyPress).toHaveBeenCalledWith('KeyR', false)
  })

  it('sends Shift with the next touched jamo key', () => {
    const onKeyPress = vi.fn()
    render(
      <VirtualKeyboard showEnglishKeys opacity={1} onKeyPress={onKeyPress} />,
    )

    fireEvent.click(screen.getAllByLabelText('Shift ⇧')[0])
    fireEvent.click(screen.getByLabelText('q'))

    expect(onKeyPress).toHaveBeenCalledWith('KeyQ', true)
  })

  it.each([
    ['KeyQ', 'left hand', 1],
    ['KeyT', 'left hand', 1],
    ['KeyO', 'right hand', 0],
    ['Slash', 'right hand', 0],
  ])('points %s, a %s key, to the other Shift', (code, _hand, expected) => {
    render(
      <VirtualKeyboard
        nextKey={{ code, shift: true }}
        showEnglishKeys
        opacity={1}
      />,
    )
    const shifts = screen.getAllByLabelText('Shift ⇧')
    expect(shifts[expected]).toHaveAttribute('data-next-shift')
    expect(shifts[1 - expected]).not.toHaveAttribute('data-next-shift')
  })

  it('sends a touched Space key through the supplied physical-key callback', () => {
    const onKeyPress = vi.fn()
    render(
      <VirtualKeyboard showEnglishKeys opacity={1} onKeyPress={onKeyPress} />,
    )

    fireEvent.click(screen.getByLabelText('Space'))

    expect(onKeyPress).toHaveBeenCalledWith('Space', false)
  })

  it('sends touched utility keys to the sound callback without typing them', () => {
    const onKeyPress = vi.fn()
    const onUtilityKeyPress = vi.fn()
    render(
      <VirtualKeyboard
        showEnglishKeys
        opacity={1}
        onKeyPress={onKeyPress}
        onUtilityKeyPress={onUtilityKeyPress}
      />,
    )

    fireEvent.click(screen.getByLabelText('Tab'))
    fireEvent.click(screen.getByLabelText('Caps Lock'))
    fireEvent.click(screen.getAllByLabelText('Shift ⇧')[0])
    fireEvent.click(screen.getByLabelText('Enter ↵'))

    expect(onUtilityKeyPress).toHaveBeenNthCalledWith(1, 'Tab')
    expect(onUtilityKeyPress).toHaveBeenNthCalledWith(2, 'CapsLock')
    expect(onUtilityKeyPress).toHaveBeenNthCalledWith(3, 'ShiftLeft')
    expect(onUtilityKeyPress).toHaveBeenNthCalledWith(4, 'Enter')
    expect(onKeyPress).not.toHaveBeenCalled()
  })

  it('sends a touched punctuation key through the supplied physical-key callback', () => {
    const onKeyPress = vi.fn()
    render(
      <VirtualKeyboard showEnglishKeys opacity={1} onKeyPress={onKeyPress} />,
    )

    fireEvent.click(screen.getByLabelText(','))

    expect(onKeyPress).toHaveBeenCalledWith('Comma', false)
  })

  it('highlights and sends Shift+Slash for a question mark', () => {
    const onKeyPress = vi.fn()
    render(
      <VirtualKeyboard
        nextKey={{ code: 'Slash', shift: true }}
        showEnglishKeys
        opacity={1}
        onKeyPress={onKeyPress}
      />,
    )

    expect(screen.getByLabelText('/')).toHaveAttribute('data-state', 'target')
    expect(screen.getByLabelText('/')).toHaveTextContent('?')
    fireEvent.click(screen.getAllByLabelText('Shift ⇧')[0])
    fireEvent.click(screen.getByLabelText('/'))

    expect(onKeyPress).toHaveBeenCalledWith('Slash', true)
  })
})
