import { useCallback, useState } from 'react'

/** Layout choices kept on this device only, never in the profile (DEC-055). */
export interface WorkspacePreferences {
  sidebarOpen: boolean
}

export const WORKSPACE_STORAGE_KEY = 'jamozy-workspace'
const DEFAULTS: WorkspacePreferences = { sidebarOpen: true }

export function readWorkspacePreferences(): WorkspacePreferences {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(WORKSPACE_STORAGE_KEY) ?? 'null',
    )
    if (typeof saved !== 'object' || saved === null) return DEFAULTS
    const { sidebarOpen } = saved as Partial<Record<string, unknown>>
    return {
      sidebarOpen:
        typeof sidebarOpen === 'boolean' ? sidebarOpen : DEFAULTS.sidebarOpen,
    }
  } catch {
    // Storage is unavailable or holds something else: use the defaults.
    return DEFAULTS
  }
}

export function useWorkspacePreferences() {
  const [preferences, setPreferences] = useState(readWorkspacePreferences)
  const updatePreferences = useCallback(
    (change: Partial<WorkspacePreferences>) => {
      const next = { ...readWorkspacePreferences(), ...change }
      setPreferences(next)
      try {
        localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // The choice still applies until the page closes.
      }
    },
    [],
  )
  return { preferences, updatePreferences }
}
