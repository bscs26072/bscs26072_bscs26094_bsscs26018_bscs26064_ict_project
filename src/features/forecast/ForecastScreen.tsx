import { DataFooter } from '../../components/DataFooter'
import { ErrorState } from '../../components/ErrorState'
import { RefreshBanner } from '../../components/RefreshBanner'
import { Card, CardTitle, Skeleton, SourceTag } from '../../components/ui'
import type { CityData } from '../../hooks/useCityData'
import { useT } from '../../hooks/useT'
import { DailyCards } from './DailyCards'
import { HourlyChart } from './HourlyChart'

function ForecastSkeleton() {
  const t = useT()
  return (
    <div className="space-y-4" aria-busy="true">
      <p className="sr-only" role="status">
        {t.forecast.loading}
      </p>
      <div className="card p-5">
        <Skeleton className="mb-3 h-4 w-32" />
        <Skeleton className="mb-4 h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
      <div className="card p-5">
        <Skeleton className="mb-4 h-4 w-28" />
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="mb-3 h-12 w-full" />
        ))}
      </div>
    </div>
  )
}

/* the hourly chart for the next day and the daily outlook */
export default function ForecastScreen({
  placeKey,
  data,
  online,
  onOpenAbout,
}: {
  placeKey: string
  data: CityData
  online: boolean
  onOpenAbout: () => void
}) {
  const t = useT()
  const { model, insights, now } = data
  if (!model || !insights) {
    if (data.error) return <ErrorState error={data.error} onRetry={data.refresh} />
    return <ForecastSkeleton />
  }

  return (
    <div className="space-y-4">
      <RefreshBanner
        error={data.error}
        online={online}
        updatedAt={data.updatedAt}
        now={now}
        onRetry={data.refresh}
      />
      <Card labelledBy="hourly-title">
        <CardTitle id="hourly-title" icon="clock">
          {t.forecast.hourlyTitle}
        </CardTitle>
        <p className="-mt-2 mb-2 text-sm text-muted">{t.forecast.hourlySubtitle}</p>
        <div className="mb-3">
          <SourceTag kind="model" />
        </div>
        <HourlyChart key={placeKey} points={model.points} now={now} best={insights.best} />
      </Card>
      <DailyCards days={insights.days} smogByDay={insights.smogByDay} now={now} />
      <DataFooter onAbout={onOpenAbout} />
    </div>
  )
}
