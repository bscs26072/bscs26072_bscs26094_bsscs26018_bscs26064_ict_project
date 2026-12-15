import { describeError, type ApiError } from '../api/http'
import { useT } from '../hooks/useT'
import { formatAgo } from '../lib/time'
import { Icon } from './Icon'
import { Button } from './ui'

/*
  shown above older data when a refresh failed, so the person knows the numbers are
  not new and can try again. offline is said plainly, it is not treated as an error.
*/
export function RefreshBanner({
  error,
  online,
  updatedAt,
  now,
  onRetry,
}: {
  error: ApiError | null
  online: boolean
  updatedAt: number | null
  now: number
  onRetry: () => void
}) {
  const t = useT()
  if (online && !error) return null
  const age = updatedAt ? t.refreshBanner.showingSaved(formatAgo(updatedAt, now, t)) : ''
  const { title } = describeError(error, t)
  return (
    <div
      role="status"
      className="fade-in flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-[var(--surface)] px-4 py-3 text-sm"
    >
      <Icon name={online ? 'alert' : 'offline'} size={18} className="shrink-0 text-muted" />
      <p className="min-w-0 flex-1 leading-relaxed">
        <span className="font-semibold">
          {online ? t.refreshBanner.couldNotRefresh(title) : t.refreshBanner.offline}
        </span>{' '}
        {age}
      </p>
      {online ? (
        <Button variant="outline" icon="refresh" onClick={onRetry}>
          {t.common.retry}
        </Button>
      ) : null}
    </div>
  )
}
