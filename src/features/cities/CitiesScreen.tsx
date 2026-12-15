import { Icon } from '../../components/Icon'
import { Sparkline } from '../../components/Sparkline'
import { AqiBadge, Button, Card, CardTitle, InlineNote, Skeleton } from '../../components/ui'
import { useAppState } from '../../hooks/appState'
import { useCityAirQuality, type CityAirSummary } from '../../hooks/useCityData'
import { useNow } from '../../hooks/useNow'
import { useT } from '../../hooks/useT'
import type { Strings } from '../../i18n'
import { displayAqi } from '../../lib/aqi'
import {
  cityName,
  getCity,
  provinceName,
  resolvePlace,
  type City,
  type ResolvedPlace,
} from '../../lib/cities'
import { formatPkWeekday, pkDateKey } from '../../lib/time'

/*
  saved cities, and a side by side comparison of 2 to 4 of them, sorted from the
  worst air to the best. each compared city shows its current aqi and a small line of
  the daily peak aqi for the coming days.
*/

const maxCompare = 4

function placeFor(cityId: string | undefined, t: Strings): ResolvedPlace | null {
  return cityId && getCity(cityId) ? resolvePlace({ kind: 'city', cityId }, t) : null
}

function CompareCard({
  place,
  summary,
  now,
  onShow,
  rank,
}: {
  place: ResolvedPlace
  summary: CityAirSummary
  now: number
  onShow: () => void
  rank: number
}) {
  const t = useT()
  const todayKey = pkDateKey(now)
  const labels = summary.days.map((d) =>
    d.dateKey === todayKey ? t.common.today : formatPkWeekday(d.sampleMs, 'short', t.meta.locale),
  )
  return (
    <li className="card flex min-w-0 flex-col gap-2 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{place.name}</p>
          <p className="truncate text-xs text-muted">{place.subtitle}</p>
        </div>
        <span className="num text-xs text-muted" aria-label={t.citiesScreen.rank(rank)}>
          #{rank}
        </span>
      </div>
      {summary.isLoading && summary.aqi == null ? (
        <>
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-10 w-full" />
        </>
      ) : summary.aqi == null && summary.error ? (
        <div className="space-y-2">
          <p className="text-sm text-muted">{t.citiesScreen.couldNotLoad}</p>
          <Button variant="outline" icon="refresh" onClick={summary.refresh}>
            {t.citiesScreen.retry}
          </Button>
        </div>
      ) : (
        <>
          <p className="num text-3xl leading-none font-bold">
            <span className="sr-only">AQI </span>
            <span dir="ltr">{displayAqi(summary.aqi)}</span>
          </p>
          <AqiBadge aqi={summary.aqi} size="sm" />
          <div className="mt-1 text-ink">
            <Sparkline
              values={summary.days.map((d) => d.maxAqi)}
              labels={labels}
              label={t.citiesScreen.sparkline(place.name, summary.days.length)}
            />
          </div>
        </>
      )}
      <button
        type="button"
        onClick={onShow}
        className="mt-auto inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink underline-offset-2 hover:underline"
      >
        {t.citiesScreen.view}
        <span className="sr-only">{t.citiesScreen.viewFor(place.name)}</span>
        <Icon name="chevronRight" size={16} className="rtl:-scale-x-100" />
      </button>
    </li>
  )
}

export default function CitiesScreen({
  onOpenPicker,
  onShowToday,
}: {
  onOpenPicker: () => void
  onShowToday: () => void
}) {
  const t = useT()
  const { favorites, toggleFavorite, compareIds, setCompareIds, setPlace, place } = useAppState()
  const now = useNow(60_000)

  const saved = favorites.map((id) => getCity(id)).filter((c): c is City => !!c)
  const chosen = (compareIds.length ? compareIds : favorites)
    .filter((id) => favorites.includes(id))
    .slice(0, maxCompare)

  /* four fixed slots, so the number of hooks never changes between renders */
  const places = [0, 1, 2, 3].map((i) => placeFor(chosen[i], t))
  const s0 = useCityAirQuality(places[0], now)
  const s1 = useCityAirQuality(places[1], now)
  const s2 = useCityAirQuality(places[2], now)
  const s3 = useCityAirQuality(places[3], now)
  const summaries = [s0, s1, s2, s3]

  const rows = places
    .map((p, i) => (p ? { place: p, summary: summaries[i] } : null))
    .filter((r): r is { place: ResolvedPlace; summary: CityAirSummary } => r != null)
    .sort((a, b) => (b.summary.aqi ?? -1) - (a.summary.aqi ?? -1))

  const toggleCompare = (id: string) => {
    if (chosen.includes(id)) setCompareIds(chosen.filter((c) => c !== id))
    else if (chosen.length < maxCompare) setCompareIds([...chosen, id])
  }

  const show = (cityId: string) => {
    setPlace({ kind: 'city', cityId })
    onShowToday()
  }

  const currentCityId = place.kind === 'city' ? place.cityId : null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">
          {t.citiesScreen.title}
        </h1>
        <Button icon="search" onClick={onOpenPicker}>
          {t.citiesScreen.find}
        </Button>
      </div>

      <Card labelledBy="saved-title">
        <CardTitle id="saved-title" icon="star">
          {t.citiesScreen.saved}
        </CardTitle>
        {saved.length ? (
          <ul className="divide-y divide-[var(--line)]">
            {saved.map((city) => (
              <li key={city.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => show(city.id)}
                  aria-current={city.id === currentCityId ? 'true' : undefined}
                  className="flex min-h-12 flex-1 items-center justify-between rounded-xl px-2 text-start hover:bg-accent-soft"
                >
                  <span>
                    <span className="block font-medium">{cityName(city, t)}</span>
                    <span className="block text-xs text-muted">{provinceName(city, t)}</span>
                  </span>
                  {city.id === currentCityId ? (
                    <span className="text-xs font-semibold text-muted">
                      {t.citiesScreen.showing}
                    </span>
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(city.id)}
                  aria-label={t.citiesScreen.removeSaved(cityName(city, t))}
                  className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent-soft"
                >
                  <Icon name="starFilled" size={20} className="text-accent" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t.citiesScreen.emptySaved}</p>
        )}
      </Card>

      <Card labelledBy="compare-title">
        <CardTitle id="compare-title" icon="compare">
          {t.citiesScreen.compareTitle}
        </CardTitle>
        {saved.length < 2 ? (
          <p className="text-sm text-muted">{t.citiesScreen.compareHint}</p>
        ) : (
          <>
            <p className="mb-2 text-sm text-muted">{t.citiesScreen.compareChoose}</p>
            <div
              className="mb-4 flex flex-wrap gap-2"
              role="group"
              aria-label={t.citiesScreen.compareGroup}
            >
              {saved.map((city) => {
                const on = chosen.includes(city.id)
                const blocked = !on && chosen.length >= maxCompare
                return (
                  <button
                    key={city.id}
                    type="button"
                    aria-pressed={on}
                    disabled={blocked}
                    onClick={() => toggleCompare(city.id)}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors duration-200 disabled:opacity-40 ${
                      on
                        ? 'border-transparent bg-accent text-accent-ink'
                        : 'border-line hover:bg-accent-soft'
                    }`}
                  >
                    {on ? <Icon name="check" size={16} /> : null}
                    {cityName(city, t)}
                  </button>
                )
              })}
            </div>
            {rows.length >= 2 ? (
              <>
                <p className="sr-only">{t.citiesScreen.sortedForScreenReaders}</p>
                <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {rows.map((row, i) => (
                    <CompareCard
                      key={row.place.key}
                      place={row.place}
                      summary={row.summary}
                      now={now}
                      rank={i + 1}
                      onShow={() => show(row.place.city.id)}
                    />
                  ))}
                </ol>
                <div className="mt-3">
                  <InlineNote>{t.citiesScreen.sortedNote}</InlineNote>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">{t.citiesScreen.chooseTwo}</p>
            )}
          </>
        )}
      </Card>
    </div>
  )
}
