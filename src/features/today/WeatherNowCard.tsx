import { Icon } from '../../components/Icon'
import { Card, CardTitle } from '../../components/ui'
import { useAppState } from '../../hooks/appState'
import { useT } from '../../hooks/useT'
import type { CurrentConditions } from '../../lib/series'
import { compassName, compassPoint, formatPercent, formatTemp, formatWind } from '../../lib/units'

/* temperature, humidity and wind right now, the weather that moves pollution around */
export function WeatherNowCard({ current }: { current: CurrentConditions }) {
  const t = useT()
  const { settings } = useAppState()
  const w = current.weather
  const point = compassPoint(w?.windDir)
  const items = [
    {
      icon: 'thermometer' as const,
      label: t.today.temperature,
      value: formatTemp(w?.temp, settings.tempUnit),
    },
    { icon: 'droplet' as const, label: t.today.humidity, value: formatPercent(w?.rh) },
    { icon: 'wind' as const, label: t.today.wind, value: formatWind(w?.wind, settings.windUnit) },
  ]
  return (
    <Card labelledBy="weather-title">
      <CardTitle id="weather-title" icon="today">
        {t.today.weatherTitle}
      </CardTitle>
      {w ? (
        <dl className="grid grid-cols-3 gap-3">
          {items.map((item) => (
            <div key={item.icon} className="rounded-2xl bg-accent-soft/60 px-3 py-2.5">
              <dt className="flex items-start gap-1 text-xs leading-tight text-muted">
                <Icon name={item.icon} size={14} className="shrink-0" />
                <span className="min-w-0 break-words">{item.label}</span>
              </dt>
              <dd className="num mt-1 text-base font-semibold whitespace-nowrap sm:text-lg">
                {/* a value with its unit, like 12 km/h, stays one left to right piece in urdu */}
                <span dir="ltr">{item.value}</span>
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-muted">{t.today.weatherMissing}</p>
      )}
      {point ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted">
          <span
            className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-line"
            aria-hidden="true"
          >
            <Icon
              name="arrowUp"
              size={14}
              style={{ transform: `rotate(${(w?.windDir ?? 0) + 180}deg)` }}
            />
          </span>
          {t.today.windFrom(compassName(point, t) ?? point)}
        </p>
      ) : null}
    </Card>
  )
}
