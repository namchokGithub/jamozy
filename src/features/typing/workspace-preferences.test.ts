import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  readWorkspacePreferences,
  updateWorkspacePreferences,
  useWorkspacePreferences,
  WORKSPACE_DEFAULTS,
  WORKSPACE_STORAGE_KEY,
} from './workspace-preferences'

describe('workspace preferences', () => {
  beforeEach(() => {
    updateWorkspacePreferences(WORKSPACE_DEFAULTS)
    localStorage.clear()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('shares a choice at once and remembers it for the next visit', () => {
    const first = renderHook(() => useWorkspacePreferences())
    const second = renderHook(() => useWorkspacePreferences())
    act(() => updateWorkspacePreferences({ handGuideOpen: false }))
    const expected = { ...WORKSPACE_DEFAULTS, handGuideOpen: false }
    expect(first.result.current).toEqual(expected)
    expect(second.result.current).toEqual(expected)
    expect(readWorkspacePreferences()).toEqual(expected)
  })

  it.each(['not json', 'null', '[]', '{"sidebarOpen":"no"}'])(
    'uses the defaults when storage holds %s',
    (saved) => {
      localStorage.setItem(WORKSPACE_STORAGE_KEY, saved)
      expect(readWorkspacePreferences()).toEqual(WORKSPACE_DEFAULTS)
    },
  )

  it('keeps a choice saved before newer ones existed', () => {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, '{"sidebarOpen":false}')
    expect(readWorkspacePreferences()).toEqual({
      ...WORKSPACE_DEFAULTS,
      sidebarOpen: false,
    })
  })

  it('still applies a choice when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { result } = renderHook(() => useWorkspacePreferences())
    act(() => updateWorkspacePreferences({ sidebarOpen: false }))
    expect(result.current.sidebarOpen).toBe(false)
  })
})
