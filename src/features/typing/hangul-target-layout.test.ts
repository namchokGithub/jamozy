import { describe, expect, it } from 'vitest'
import { segmentTargetWords, targetSizeFor } from './hangul-target-layout'

describe('segmentTargetWords', () => {
  it('groups syllables into words split by spaces', () => {
    const characters = Array.from('저는 학생입니다')
    expect(segmentTargetWords(characters, (c) => c === ' ')).toEqual([
      { kind: 'word', items: ['저', '는'] },
      { kind: 'space', item: ' ' },
      { kind: 'word', items: ['학', '생', '입', '니', '다'] },
    ])
  })

  it('keeps a target without spaces as one word', () => {
    expect(segmentTargetWords(['죄', '송'], () => false)).toEqual([
      { kind: 'word', items: ['죄', '송'] },
    ])
  })
})

describe('targetSizeFor', () => {
  it.each([
    ['가', 'large'],
    ['죄송합니다', 'large'],
    ['저는 학생이에', 'medium'],
    ['저는 학생입니다', 'medium'],
    ['만나서 반갑습니다', 'small'],
    ['저는 매일 아침 커피를 마시고 학교에 갑니다', 'small'],
  ])('shows %s as %s, counting spaces', (target, size) => {
    expect(targetSizeFor([target])).toBe(size)
  })

  it('uses the longest target for the whole lesson', () => {
    expect(targetSizeFor(['가', '만나서 반갑습니다', '나'])).toBe('small')
    expect(targetSizeFor([])).toBe('large')
  })
})
