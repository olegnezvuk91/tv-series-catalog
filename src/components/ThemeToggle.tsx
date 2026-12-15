import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme.ts'

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  // The icon shows the theme that a click turns on, the same as the label.
  const Icon = isDark ? Sun : Moon

  return (
    <button
      type="button"
      aria-label={isDark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
      onClick={toggleTheme}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-zinc-600 ring-1 ring-black/10 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:bg-zinc-900 dark:text-zinc-400 dark:ring-white/10 dark:hover:text-zinc-100 dark:focus-visible:outline-amber-400"
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  )
}
