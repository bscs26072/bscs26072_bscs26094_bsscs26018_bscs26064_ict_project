import { Icon } from '../../components/Icon'
import { Card, CardTitle, InlineNote, Skeleton, SourceTag } from '../../components/ui'
import { useGroundStation } from '../../hooks/useGroundStation'
import { useT } from '../../hooks/useT'
import { formatAgo, formatPkTime } from '../../lib/time'
import { formatPm } from '../../lib/units'

/*
  a reality check from the nearest ground sensor (openaq). the measured value is shown
  next to the model value, both clearly labelled, so the difference is visible.
  when there is no station nearby (or no api key) it shrinks to one quiet line.
*/
export function GroundSensorCard({
  lat,
  lon,
  modelPm25,
  now,
  onAbout,
}: {
  lat: number
  lon: number
  modelPm25: number | null
  now: number
  onAbout: () => void
}) {
  const t = useT()
  const state = useGroundStation(lat, lon)

  if (state.status === 'loading') {
    return (
      <Card>
        <Skeleton className="mb-3 h-5 w-40" />
        <Skeleton className="h-16 w-full" />
      </Card>
    )
  }

  if (state.status !== 'ready') {
    /* no key or no station within 25 km: the brief asks for exactly this line */
    const text = state.status === 'error' ? t.today.sensorError : t.today.noStation
    return (
      <p className="flex items-center gap-2 px-1 text-sm text-muted">
        <Icon name="sensor" size={16} />
        {text}
      </p>
    )
  }

  const { reading } = state
  const difference =
    modelPm25 != null && reading.pm25 > 0
      ? Math.round(((modelPm25 - reading.pm25) / reading.pm25) * 100)
      : null

  return (
    <Card labelledBy="sensor-title">
      <CardTitle id="sensor-title" icon="sensor">
        {t.today.sensorTitle}
      </CardTitle>
      <p className="text-sm text-muted">
        {reading.stationName}
        {reading.locality ? `, ${reading.locality}` : ''} ·{' '}
        {t.today.kmAway(reading.distanceKm.toFixed(1))}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-line p-3">
          <SourceTag kind="sensor" />
          <p className="mt-2">
            <span dir="ltr">
              <span className="num text-2xl font-bold">{formatPm(reading.pm25)}</span>
              <span className="ms-1 text-xs text-muted">{t.today.pm25Unit}</span>
            </span>
          </p>
          <p className="text-xs text-muted">
            {t.today.measuredAt(
              formatPkTime(reading.measuredAt),
              formatAgo(reading.measuredAt, now, t),
            )}
          </p>
        </div>
        <div className="rounded-2xl border border-line p-3">
          <SourceTag kind="model" />
          <p className="mt-2">
            <span dir="ltr">
              <span className="num text-2xl font-bold">{formatPm(modelPm25)}</span>
              <span className="ms-1 text-xs text-muted">{t.today.pm25Unit}</span>
            </span>
          </p>
          <p className="text-xs text-muted">{t.today.modelThisHour}</p>
        </div>
      </div>
      {difference != null && Math.abs(difference) >= 10 ? (
        <p className="mt-3 text-sm">
          {t.today.modelDifference(Math.abs(difference), difference > 0)}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <InlineNote>{t.today.modelVsSensor}</InlineNote>
        <button
          type="button"
          onClick={onAbout}
          className="min-h-11 text-sm font-semibold text-ink underline underline-offset-2"
        >
          {t.today.aboutData}
        </button>
      </div>
      {reading.provider ? (
        <p className="mt-1 text-xs text-muted">{t.today.provider(reading.provider)}</p>
      ) : null}
    </Card>
  )
}
