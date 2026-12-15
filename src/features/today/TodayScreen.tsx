import { DataFooter } from '../../components/DataFooter'
import { ErrorState } from '../../components/ErrorState'
import { RefreshBanner } from '../../components/RefreshBanner'
import type { CityData } from '../../hooks/useCityData'
import { useT } from '../../hooks/useT'
import type { ResolvedPlace } from '../../lib/cities'
import { buildShareText } from '../../lib/share'
import { AqiHero } from './AqiHero'
import { BestTimeCard } from './BestTimeCard'
import { GroundSensorCard } from './GroundSensorCard'
import { HealthCard } from './HealthCard'
import { NextDaysStrip } from './NextDaysStrip'
import { Pm25Card } from './Pm25Card'
import { SeasonBanner } from './SeasonBanner'
import { ShareButton } from './ShareButton'
import { SmogRiskCard } from './SmogRisk'
import { TodaySkeleton } from './TodaySkeleton'
import { WeatherNowCard } from './WeatherNowCard'

/*
  the main screen, built to be read at a glance:
  how bad the air is now, how the next days look, whether smog is building, and what
  to do. on wide screens it becomes a two column dashboard.
*/
export function TodayScreen({
  place,
  data,
  online,
  onOpenForecast,
  onOpenSettings,
  onOpenAbout,
}: {
  place: ResolvedPlace
  data: CityData
  online: boolean
  onOpenForecast: () => void
  onOpenSettings: () => void
  onOpenAbout: () => void
}) {
  const t = useT()
  const { model, insights, now } = data

  if (!model) {
    if (data.error) return <ErrorState error={data.error} onRetry={data.refresh} />
    return <TodaySkeleton />
  }

  const current = model.current
  const buildShare = () =>
    buildShareText(
      {
        placeName: place.isGps ? t.share.gpsPlace(place.name, place.subtitle) : place.name,
        aqi: current.aqi,
        pm25: current.pollutants.pm25,
        pm25Avg24h: current.pm25Avg24h,
        dominant: current.dominant,
        smogLevel: insights?.todaySmog?.level ?? null,
        updatedAt: data.updatedAt,
        url: window.location.origin,
      },
      t,
    )

  return (
    <div className="space-y-4">
      <RefreshBanner
        error={data.error}
        online={online}
        updatedAt={data.updatedAt}
        now={now}
        onRetry={data.refresh}
      />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <AqiHero current={model.current} />
          <SeasonBanner city={place.city} now={now} />
          <NextDaysStrip days={insights?.days ?? []} now={now} onOpenForecast={onOpenForecast} />
          <SmogRiskCard risk={insights?.todaySmog ?? null} dayLabel={t.common.today} />
        </div>
        <div className="space-y-4">
          <Pm25Card current={model.current} />
          <BestTimeCard best={insights?.best ?? null} now={now} onOpenForecast={onOpenForecast} />
          <HealthCard aqi={model.current.aqi} onChangeProfile={onOpenSettings} />
          <WeatherNowCard current={model.current} />
          <GroundSensorCard
            lat={place.lat}
            lon={place.lon}
            modelPm25={model.current.pollutants.pm25}
            now={now}
            onAbout={onOpenAbout}
          />
          <ShareButton buildText={buildShare} />
        </div>
      </div>
      <DataFooter onAbout={onOpenAbout} />
    </div>
  )
}
