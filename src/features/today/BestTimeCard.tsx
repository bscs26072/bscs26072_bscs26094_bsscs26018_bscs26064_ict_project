import { AqiBadge, Card, CardTitle } from '../../components/ui'
import { useT } from '../../hooks/useT'
import { bestTimeSentence, type BestWindow } from '../../lib/forecast'

/* the cleanest two hours in the next day, preferring daylight hours */
export function BestTimeCard({
  best,
  now,
  onOpenForecast,
}: {
  best: BestWindow | null
  now: number
  onOpenForecast: () => void
}) {
  const t = useT()
  if (!best) return null
  return (
    <Card labelledBy="best-title">
      <CardTitle id="best-title" icon="clock">
        {t.today.bestTimeTitle}
      </CardTitle>
      <p className="text-[0.95rem] font-medium">{bestTimeSentence(best, now, t)}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <AqiBadge aqi={best.meanAqi} size="sm" showValue />
        <button
          type="button"
          onClick={onOpenForecast}
          className="min-h-11 text-sm font-semibold text-ink underline underline-offset-2"
        >
          {t.today.seeHourly}
        </button>
      </div>
    </Card>
  )
}
