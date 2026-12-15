import { describeError } from '../api/http'
import { useT } from '../hooks/useT'
import { Icon } from './Icon'
import { Button } from './ui'

/* a friendly message instead of an error dump, with a way to try again */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT()
  const { title, message } = describeError(error, t)
  const offline = typeof navigator !== 'undefined' && !navigator.onLine
  return (
    <div
      className="card fade-in flex flex-col items-center gap-3 px-6 py-10 text-center"
      role="alert"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-ink">
        <Icon name={offline ? 'offline' : 'alert'} size={26} />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-sm leading-relaxed text-muted">{message}</p>
      <Button icon="refresh" onClick={onRetry} className="mt-2">
        {t.common.retry}
      </Button>
    </div>
  )
}
