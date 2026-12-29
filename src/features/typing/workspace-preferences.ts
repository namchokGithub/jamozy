import { create } from 'zustand'

/** Layout choices kept on this device only, never in the profile (DEC-055). */
export interface WorkspacePreferences {
  sidebarOpen: boolean
  handGuideOpen: boolean
  focusMode: boolean
}

export const WORKSPACE_STORAGE_KEY = 'jamozy-workspace'
export const WORKSPACE_DEFAULTS: WorkspacePreferences = {
  sidebarOpen: true,
  handGuideOpen: true,
  focusMode: false,
}

export function readWorkspacePreferences(): WorkspacePreferences {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(WORKSPACE_STORAGE_KEY) ?? 'null',
    )
    if (typeof saved !== 'object' || saved === null) return WORKSPACE_DEFAULTS
    const values = saved as Partial<Record<string, unknown>>
    const read = (key: keyof WorkspacePreferences) => {
      const value = values[key]
      return typeof value === 'boolean' ? value : WORKSPACE_DEFAULTS[key]
    }
    return {
      sidebarOpen: read('sidebarOpen'),
      handGuideOpen: read('handGuideOpen'),
      focusMode: read('focusMode'),
    }
  } catch {
    // Storage is unavailable or holds something else: use the defaults.
    return WORKSPACE_DEFAULTS
  }
}

const useStore = create(readWorkspacePreferences)

export function updateWorkspacePreferences(
  change: Partial<WorkspacePreferences>,
) {
  useStore.setState(change)
  try {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEY,
      JSON.stringify(useStore.getState()),
    )
  } catch {
    // The choice still applies until the page closes.
  }
}

/** Shared, so every part of the page sees a change at once. */
export function useWorkspacePreferences(): WorkspacePreferences {
  return useStore()
}
