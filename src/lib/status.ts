import type { ApiError } from '../api/http'
import { en, type Strings } from '../i18n/en'
import { formatAgo, formatPkTime } from './time'

export interface DataStatus {
  updatedAt: number | null
  isRefreshing: boolean
  isStale: boolean
  online: boolean
  error: ApiError | null
  now: number
}

/* one short line that always tells the truth about how fresh the numbers are */
export function statusText(
  status: DataStatus,
  t: Strings = en,
): { text: string; tone: 'normal' | 'warn' } {
  const { updatedAt, isRefreshing, online, error, now, isStale } = status
  const ago = (ms: number) => formatAgo(ms, now, t)
  if (!online) {
    return {
      text: updatedAt ? t.status.offlineShowing(ago(updatedAt)) : t.status.offline,
      tone: 'warn',
    }
  }
  if (isRefreshing) return { text: t.status.updating, tone: 'normal' }
  if (error && updatedAt) return { text: t.status.couldNotRefresh(ago(updatedAt)), tone: 'warn' }
  if (error) return { text: t.status.couldNotLoad, tone: 'warn' }
  if (updatedAt) {
    return {
      text: t.status.updated(formatPkTime(updatedAt), isStale ? ago(updatedAt) : null),
      tone: isStale ? 'warn' : 'normal',
    }
  }
  return { text: t.status.loading, tone: 'normal' }
}
