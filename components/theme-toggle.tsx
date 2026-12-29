'use client'

import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

// Shared state so two mounted instances stay in sync
const subscribers = new Set<(t: Theme) => void>()

function notifyAll(theme: Theme) {
  subscribers.forEach((fn) => fn(theme))
}

function getStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem('theme')
    if (stored === 'light' || stored === 'dark') return stored
  } catch {}
  return 'dark'
}

function applyTheme(theme: Theme) {
  const html = document.documentElement
  html.classList.toggle('theme-dark', theme === 'dark')
  html.classList.toggle('theme-light', theme === 'light')
  try {
    localStorage.setItem('theme', theme)
  } catch {}
}

/** Set the theme from anywhere (e.g. the hidden shell) and sync all toggles. */
export function setSiteTheme(theme: Theme) {
  applyTheme(theme)
  notifyAll(theme)
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null)

  useEffect(() => {
    const initial = getStoredTheme()
    setTheme(initial)
    subscribers.add(setTheme)
    return () => { subscribers.delete(setTheme) }
  }, [])

  function toggle() {
    const next: Theme = (theme ?? getStoredTheme()) === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    notifyAll(next)
  }

  // Before the stored theme is known the button still takes up its place.
  return (
    <button
      type='button'
      onClick={toggle}
      aria-label={theme === 'light' ? 'Switch to night' : 'Switch to day'}
      className='nav-toggle'
    >
      <svg width='22' height='22' viewBox='0 0 24 24' aria-hidden='true'>
        <circle cx='12' cy='12' r='9' fill='none' stroke='currentColor' strokeWidth='2.2' />
        <path d='M12 3a9 9 0 0 1 0 18z' fill='currentColor' />
      </svg>
    </button>
  )
}
