import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  applyThemeClass,
  getSystemTheme,
  readStoredTheme,
  toggleTheme,
  writeStoredTheme,
  type ThemePreference,
} from '@/lib/theme'
import { ThemeContext } from '@/theme/theme-context'

function subscribeSystemTheme(onStoreChange: () => void) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', onStoreChange)
  return () => mq.removeEventListener('change', onStoreChange)
}

function useSystemThemeSnapshot() {
  return useSyncExternalStore(subscribeSystemTheme, getSystemTheme, () => 'light' as const)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference | null>(() => readStoredTheme())
  const system = useSystemThemeSnapshot()
  const resolved = preference ?? system

  useEffect(() => {
    applyThemeClass(resolved)
  }, [resolved])

  const setTheme = useCallback((theme: ThemePreference) => {
    writeStoredTheme(theme)
    setPreference(theme)
  }, [])

  const toggle = useCallback(() => {
    const next = toggleTheme(resolved)
    writeStoredTheme(next)
    setPreference(next)
  }, [resolved])

  const value = useMemo(
    () => ({ preference, resolved, setTheme, toggle }),
    [preference, resolved, setTheme, toggle],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
