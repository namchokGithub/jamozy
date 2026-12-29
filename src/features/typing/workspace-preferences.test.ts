import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  readWorkspacePreferences,
  useWorkspacePreferences,
  WORKSPACE_STORAGE_KEY,
} from './workspace-preferences'

describe('workspace preferences', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('remembers a choice for the next visit', () => {
    const { result } = renderHook(() => useWorkspacePreferences())
    expect(result.current.preferences.sidebarOpen).toBe(true)
    act(() => result.current.updatePreferences({ sidebarOpen: false }))
    expect(result.current.preferences.sidebarOpen).toBe(false)
    expect(readWorkspacePreferences().sidebarOpen).toBe(false)
  })

  it.each(['not json', 'null', '[]', '{"sidebarOpen":"no"}'])(
    'uses the defaults when storage holds %s',
    (saved) => {
      localStorage.setItem(WORKSPACE_STORAGE_KEY, saved)
      expect(readWorkspacePreferences()).toEqual({ sidebarOpen: true })
    },
  )

  it('still applies a choice when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { result } = renderHook(() => useWorkspacePreferences())
    act(() => result.current.updatePreferences({ sidebarOpen: false }))
    expect(result.current.preferences.sidebarOpen).toBe(false)
  })
})
