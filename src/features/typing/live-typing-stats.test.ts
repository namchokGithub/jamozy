import { describe, expect, it } from 'vitest'
import {
  pressKey,
  startLessonSession,
} from '../../domain/korean/lesson-session'
import {
  comboLook,
  liveTypingStats,
  sessionKeystrokes,
} from './live-typing-stats'

describe('sessionKeystrokes', () => {
  it('adds finished exercises to the current one', () => {
    let session = startLessonSession([
      { id: 'a', targetText: '가' },
      { id: 'b', targetText: '나' },
    ])
    // ㄱ, a wrong key, ㅏ finish the first; ㄴ and a wrong key start the second.
    for (const code of ['KeyR', 'KeyQ', 'KeyK', 'KeyS', 'KeyQ'])
      session = pressKey(session, code, false, 0)
    expect(sessionKeystrokes(session)).toEqual({ accepted: 3, rejected: 2 })
  })
})

describe('liveTypingStats', () => {
  it('counts five accepted keystrokes as a word', () => {
    expect(
      liveTypingStats({ accepted: 50, rejected: 0 }, 1_000, 61_000),
    ).toEqual({ wpm: 10, accuracy: 100 })
  })

  it('rounds accuracy and shows 0 before the first key', () => {
    expect(
      liveTypingStats({ accepted: 2, rejected: 1 }, 0, 60_000).accuracy,
    ).toBe(67)
    expect(liveTypingStats({ accepted: 0, rejected: 0 }, 0, 0)).toEqual({
      wpm: 0,
      accuracy: 0,
    })
  })

  it('treats the first second as a full second', () => {
    expect(liveTypingStats({ accepted: 1, rejected: 0 }, 5_000, 0).wpm).toBe(12)
  })
})

describe('comboLook', () => {
  it('grows at 10, 20, and 50', () => {
    expect([0, 9, 10, 20, 50].map((combo) => comboLook(combo).scale)).toEqual([
      1, 1, 1.1, 1.2, 1.25,
    ])
  })
})
