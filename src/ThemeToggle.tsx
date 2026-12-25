import { resolve, useTheme } from './theme'

/** The portfolio's theme control. The icon and its name say what the next tap gives. */
export function ThemeToggle() {
  const { next, toggle } = useTheme()
  const label = next === 'system' ? "Follow the device's own theme" : `Switch to ${next} theme`
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-gray-700 hover:bg-gray-100 active:bg-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
        {resolve(next) === 'dark' ? (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  )
}
