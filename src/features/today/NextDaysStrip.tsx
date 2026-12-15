import { AqiIcon } from '../../components/AqiIcon'
import { Card, CardTitle } from '../../components/ui'
import { TrendIcon } from '../../components/TrendIcon'
import { useT } from '../../hooks/useT'
import { categoryFor, displayAqi } from '../../lib/aqi'
import type { DaySummary } from '../../lib/forecast'
import { formatPkWeekday, pkDateKey } from '../../lib/time'

/* a one line look at the coming days: the daily peak aqi with its category icon */
export function NextDaysStrip({
  days,
  now,
  onOpenForecast,
}: {
  days: DaySummary[]
  now: number
  onOpenForecast: () => void
}) {
  const t = useT()
  if (!days.length) return null
  const todayKey = pkDateKey(now)
  return (
    <Card labelledBy="days-title">
      <CardTitle
        id="days-title"
        icon="forecast"
        action={
          <button
            type="button"
            onClick={onOpenForecast}
            className="min-h-11 rounded-full px-2 text-sm font-semibold text-ink underline-offset-2 hover:underline"
          >
            {t.today.fullForecast}
          </button>
        }
      >
        {t.today.daysTitle}
      </CardTitle>
      <ol className="grid grid-cols-5 gap-1">
        {days.map((day) => {
          const label =
            day.dateKey === todayKey
              ? t.common.today
              : formatPkWeekday(day.sampleMs, 'short', t.meta.locale)
          const category = day.maxAqi != null ? categoryFor(day.maxAqi) : null
          return (
            <li key={day.dateKey} className="flex flex-col items-center gap-1.5 py-1 text-center">
              <span className="text-xs font-semibold text-muted">{label}</span>
              {category && day.maxAqi != null ? (
                <span
                  className="num inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-bold"
                  style={{ backgroundColor: category.color, color: category.onColor }}
                >
                  <AqiIcon category={category.id} size={13} />
                  <span dir="ltr">{displayAqi(day.maxAqi)}</span>
                </span>
              ) : (
                <span className="text-xs text-muted">--</span>
              )}
              <span className="sr-only">
                {category && day.maxAqi != null
                  ? t.today.peak(displayAqi(day.maxAqi), t.aqi.categories[category.id].label)
                  : t.common.noData}
              </span>
              <TrendIcon trend={day.trend} size={15} />
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
