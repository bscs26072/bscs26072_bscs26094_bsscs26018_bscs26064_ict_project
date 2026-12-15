import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext } from '../hooks/toast'

/* short messages such as "Copied to clipboard", read out by screen readers */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback((text: string) => {
    window.clearTimeout(timer.current)
    setMessage(text)
    timer.current = window.setTimeout(() => setMessage(null), 3200)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4"
      >
        {message ? (
          <div className="toast-in rounded-full bg-[var(--ink)] px-4 py-2.5 text-sm font-medium text-[var(--surface-solid)] shadow-lg">
            {message}
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  )
}
