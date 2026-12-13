export const THEME_STORAGE_KEY = 'sda-theme'

export type ThemePreference = 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function readStoredTheme(): ThemePreference | null {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    if (raw === 'light' || raw === 'dark') return raw
  } catch {
    // private mode / blocked storage
  }
  return null
}

export function writeStoredTheme(theme: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // ignore
  }
}

/** Prefer explicit localStorage; otherwise follow system. */
export function resolveTheme(stored: ThemePreference | null = readStoredTheme()): ResolvedTheme {
  return stored ?? getSystemTheme()
}

export function applyThemeClass(theme: ResolvedTheme, root: HTMLElement = document.documentElement): void {
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

export function toggleTheme(current: ResolvedTheme): ThemePreference {
  return current === 'dark' ? 'light' : 'dark'
}
