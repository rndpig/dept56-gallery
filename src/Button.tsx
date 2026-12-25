import React, { useRef, useState } from 'react'

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <svg className={`h-5 w-5 animate-spin motion-reduce:animate-pulse ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

type Props = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
  variant?: 'primary' | 'secondary' | 'danger'
  busy?: boolean
  busyLabel?: string
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => unknown
}

// Written out so Tailwind keeps these component classes.
const variants = { primary: 'btn-primary', secondary: 'btn-secondary', danger: 'btn-danger' }

/**
 * The gallery's button (styles in index.css). If onClick returns a promise the button shows a spinner
 * and ignores further taps until it settles. Pass `busy` when the work is tracked somewhere else.
 */
export function Button({ variant = 'secondary', busy, busyLabel, onClick, className = '', children, ...props }: Props) {
  const [pending, setPending] = useState(false)
  const lock = useRef(false)
  const working = busy || pending

  const click = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (working || lock.current) {
      e.preventDefault()
      return
    }
    const result = onClick?.(e)
    if (result instanceof Promise) {
      lock.current = true
      setPending(true)
      result.finally(() => {
        lock.current = false
        setPending(false)
      })
    }
  }

  return (
    <button
      type="button"
      {...props}
      onClick={click}
      aria-busy={working || undefined}
      aria-label={working && busyLabel ? busyLabel : props['aria-label']}
      className={`btn ${variants[variant]} ${className}`}
    >
      {/* The label keeps its space while the spinner covers it, so the width never jumps. */}
      <span className={`inline-flex items-center gap-2 ${working ? 'opacity-0' : ''}`}>{children}</span>
      {working && <Spinner className="absolute inset-0 m-auto" />}
    </button>
  )
}
