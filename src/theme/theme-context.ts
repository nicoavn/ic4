import { createContext, useContext } from 'react'
import type { ResolvedTheme, ThemePreference } from '@/lib/theme'

export type ThemeContextValue = {
  /** Explicit preference if the user has toggled; null means follow system. */
  preference: ThemePreference | null
  resolved: ResolvedTheme
  setTheme: (theme: ThemePreference) => void
  toggle: () => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
