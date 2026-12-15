import { AqiScale } from '../../components/AqiScale'
import { AqiBadge, Card, InlineNote, SourceTag } from '../../components/ui'
import { useT } from '../../hooks/useT'
import { aqiDisplayCap, categoryFor, displayAqi } from '../../lib/aqi'
import type { CurrentConditions } from '../../lib/series'

/* the big number: current aqi, its category in words and icon, and one plain sentence */
export function AqiHero({ current }: { current: CurrentConditions }) {
  const t = useT()
  const aqi = current.aqi
  const category = aqi != null ? categoryFor(aqi) : null
  const dominant = current.dominant ? t.aqi.pollutants[current.dominant] : null

  return (
    <Card labelledBy="hero-title" className="relative overflow-hidden">
      <h2 id="hero-title" className="text-sm font-semibold text-muted">
        {t.today.heroTitle}
      </h2>

      <div className="mt-2 flex items-end gap-3">
        <p className="num text-[5.25rem] leading-none font-bold tracking-tighter text-ink sm:text-[6rem]">
          <span className="sr-only">AQI </span>
          <span dir="ltr">{displayAqi(aqi)}</span>
        </p>
        <div className="mb-2 text-xs leading-tight text-muted">
          <div className="font-semibold text-ink">{t.today.usAqi}</div>
          <div>{t.today.epaScale}</div>
        </div>
      </div>

      <div className="mt-3">
        <AqiBadge aqi={aqi} size="lg" />
      </div>

      <div className="mt-4">
        <AqiScale aqi={aqi} />
      </div>

      {category ? (
        <p className="mt-3 text-[1.05rem] leading-snug font-medium text-ink">
          {t.aqi.categories[category.id].summary}
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">{t.today.noValue}</p>
      )}

      {dominant ? (
        <p className="mt-2 text-sm text-muted">
          {t.today.mainPollutant}: <span className="font-semibold text-ink">{dominant.label}</span>{' '}
          ({dominant.name})
        </p>
      ) : null}

      <div className="mt-3">
        <SourceTag kind="model" />
      </div>

      <div className="mt-3 space-y-1.5 empty:hidden">
        {aqi != null && aqi > aqiDisplayCap ? (
          <InlineNote icon="alert">{t.today.beyondScale}</InlineNote>
        ) : null}
        {current.aqiSource === 'computed' ? <InlineNote>{t.today.computedNote}</InlineNote> : null}
        {current.aqiSource === 'interpolated' ? (
          <InlineNote>{t.today.interpolatedNote}</InlineNote>
        ) : null}
      </div>
    </Card>
  )
}
