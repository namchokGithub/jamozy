import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { startTypingSession } from '../../domain/korean/typing-session'
import StageTarget from './StageTarget'

vi.mock('./jamo-svg-flag', () => ({ isJamoSvgRendererEnabled: () => false }))

test('a sentence drawn on Canvas uses the narrow space the stage reserves', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const { container } = render(
    <StageTarget
      session={startTypingSession('가 나.')}
      lessonTargets={['가 나.', '다']}
    />,
  )
  expect(screen.getByRole('img', { name: '가 나.' })).toBeInTheDocument()
  expect(container.querySelectorAll('canvas')).toHaveLength(3)
  expect(screen.getByTestId('space-step')).toHaveAttribute(
    'data-state',
    'pending',
  )
})
