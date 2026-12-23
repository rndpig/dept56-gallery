// Light/dark theming, the portfolio's three-state pattern (see grocery-list).
// The page's own script (index.html) sets the theme before first paint, so keep the two in sync.
import { useCallback, useSyncExternalStore } from 'react'

export type ThemeChoice = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'd56-theme'
const THEME_COLOR = { light: '#f9fafb', dark: '#0f1115' } as const
const CYCLE: Record<ThemeChoice, ThemeChoice> = { system: 'light', light: 'dark', dark: 'system' }

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

function readChoice(): ThemeChoice {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw === 'light' || raw === 'dark' ? raw : 'system'
  } catch {
    return 'system'
  }
}

function saveChoice(next: ThemeChoice) {
  try {
    if (next === 'system') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Non-fatal: the theme still applies for this session.
  }
}

export function resolve(next: ThemeChoice): ResolvedTheme {
  if (next !== 'system') return next
  return systemDark().matches ? 'dark' : 'light'
}

function apply(next: ThemeChoice) {
  const resolved = resolve(next)
  const root = document.documentElement
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[resolved])
}

let choice = readChoice()
apply(choice)
const listeners = new Set<() => void>()

function announce() {
  apply(choice)
  listeners.forEach((l) => l())
}

systemDark().addEventListener('change', () => {
  if (choice === 'system') announce()
})

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useTheme() {
  const current = useSyncExternalStore(subscribe, () => choice)
  const toggle = useCallback(() => {
    choice = CYCLE[choice]
    saveChoice(choice)
    announce()
  }, [])
  return { choice: current, next: CYCLE[current], toggle }
}
