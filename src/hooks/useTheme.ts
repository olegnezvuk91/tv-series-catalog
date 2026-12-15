import { useLayoutEffect, useState, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

// The inline script in index.html repeats this key and the theme choice rule,
// because it runs before any module. Keep both places in sync.
const STORAGE_KEY = 'theme'
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')

/** Returns null if nothing valid is saved or the storage is not available. */
function readSavedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Without storage the choice lasts until the page reloads.
  }
}

function subscribeToSystemTheme(onChange: () => void) {
  darkQuery.addEventListener('change', onChange)
  return () => darkQuery.removeEventListener('change', onChange)
}

function getSystemTheme(): Theme {
  return darkQuery.matches ? 'dark' : 'light'
}

export function useTheme() {
  const [chosenTheme, setChosenTheme] = useState(readSavedTheme)
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
  )
  const theme = chosenTheme ?? systemTheme

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setChosenTheme(nextTheme)
    saveTheme(nextTheme)
  }

  return { theme, toggleTheme }
}
