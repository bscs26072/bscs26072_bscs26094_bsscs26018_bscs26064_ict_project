import { Icon } from './Icon'
import { useT } from '../hooks/useT'
import type { Trend } from '../lib/forecast'

/* a small arrow for how a day compares with the day before, with words for screen readers */
export function TrendIcon({ trend, size = 16 }: { trend: Trend | null; size?: number }) {
  const t = useT()
  if (!trend) return <span className="h-4" aria-hidden="true" />
  const trendText = t.trend
  const name = trend === 'worse' ? 'trendUp' : trend === 'better' ? 'trendDown' : 'trendFlat'
  return (
    <span className="inline-flex text-muted" title={trendText[trend]}>
      {/* the arrows follow the reading direction, like the list of days */}
      <Icon name={name} size={size} className="rtl:-scale-x-100" />
      <span className="sr-only">{trendText[trend]}</span>
    </span>
  )
}
