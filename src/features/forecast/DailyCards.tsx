import { useState } from 'react'
import { BottomSheet } from '../../components/BottomSheet'
import { Icon } from '../../components/Icon'
import { TrendIcon } from '../../components/TrendIcon'
import { AqiBadge, Card, CardTitle, InlineNote } from '../../components/ui'
import { useT } from '../../hooks/useT'
import type { Strings } from '../../i18n'
import { displayAqi } from '../../lib/aqi'
import type { DaySummary } from '../../lib/forecast'
import type { SmogRisk } from '../../lib/smogRisk'
import { formatPkDayMonth, formatPkWeekday, relativeDayLabel } from '../../lib/time'
import { SmogFactorList, SmogLevelChip } from '../today/SmogRisk'

/*
  one row per day: the category that covers most hours, the lowest and highest aqi,
  how it compares with the day before, and the smog risk. tap a day for the details.
*/

function rangeText(day: DaySummary, t: Strings): string {
  if (day.minAqi == null || day.maxAqi == null) return t.common.noData
  if (Math.round(day.minAqi) === Math.round(day.maxAqi)) {
    return t.forecast.rangeSingle(displayAqi(day.maxAqi))
  }
  return t.forecast.range(displayAqi(day.minAqi), displayAqi(day.maxAqi))
}

function DaySheet({
  day,
  risk,
  onClose,
}: {
  day: DaySummary | null
  risk: SmogRisk | null
  onClose: () => void
}) {
  const t = useT()
  const locale = t.meta.locale
  const title = day
    ? `${formatPkWeekday(day.sampleMs, 'long', locale)} ${formatPkDayMonth(day.sampleMs, locale)}`
    : ''
  return (
    <BottomSheet open={!!day} onClose={onClose} title={title}>
      {day ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted">{t.forecast.mostOfDay}</p>
            {day.category ? <AqiBadge categoryId={day.category} /> : <AqiBadge aqi={null} />}
            {day.category ? (
              <p className="text-sm">{t.aqi.categories[day.category].summary}</p>
            ) : null}
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line p-3">
              <dt className="text-xs text-muted">{t.forecast.lowest}</dt>
              <dd className="mt-1">
                <AqiBadge aqi={day.minAqi} size="sm" showValue />
              </dd>
            </div>
            <div className="rounded-2xl border border-line p-3">
              <dt className="text-xs text-muted">{t.forecast.highest}</dt>
              <dd className="mt-1">
                <AqiBadge aqi={day.maxAqi} size="sm" showValue />
              </dd>
            </div>
          </dl>
          {day.dominantPollutant ? (
            <p className="text-sm">
              {t.forecast.mainPollutant}:{' '}
              <span className="font-semibold">{t.aqi.pollutants[day.dominantPollutant].label}</span>{' '}
              ({t.aqi.pollutants[day.dominantPollutant].name})
            </p>
          ) : null}
          {day.hoursWithData < day.hours.length || day.hours.length < 24 ? (
            <InlineNote>{t.forecast.basedOnHours(day.hoursWithData)}</InlineNote>
          ) : null}

          <div className="border-t border-line pt-4">
            <h3 className="mb-2 flex items-center justify-between gap-2 text-base font-semibold">
              {t.forecast.smogTitle}
              {risk ? <SmogLevelChip level={risk.level} /> : null}
            </h3>
            {risk ? (
              <>
                <p className="mb-3 text-sm">{t.smog.levels[risk.level].summary}</p>
                <SmogFactorList risk={risk} />
              </>
            ) : (
              <p className="text-sm text-muted">{t.forecast.smogNoData}</p>
            )}
          </div>
        </div>
      ) : null}
    </BottomSheet>
  )
}

export function DailyCards({
  days,
  smogByDay,
  now,
}: {
  days: DaySummary[]
  smogByDay: Map<string, SmogRisk>
  now: number
}) {
  const t = useT()
  const [openKey, setOpenKey] = useState<string | null>(null)
  const openDay = days.find((d) => d.dateKey === openKey) ?? null

  return (
    <Card labelledBy="daily-title">
      <CardTitle id="daily-title" icon="forecast">
        {t.forecast.dailyTitle}
      </CardTitle>
      {days.length ? (
        <ul className="divide-y divide-[var(--line)] lg:grid lg:grid-cols-5 lg:gap-3 lg:divide-y-0">
          {days.map((day) => {
            const risk = smogByDay.get(day.dateKey) ?? null
            const dayName = relativeDayLabel(day.dateKey, now, day.sampleMs, t)
            const date = formatPkDayMonth(day.sampleMs, t.meta.locale)
            const range = rangeText(day, t)
            return (
              <li key={day.dateKey}>
                <button
                  type="button"
                  onClick={() => setOpenKey(day.dateKey)}
                  className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 rounded-2xl px-1 py-3 text-start transition-colors duration-200 hover:bg-accent-soft lg:flex lg:h-full lg:flex-col lg:items-start lg:border lg:border-line lg:p-3"
                  aria-label={t.forecast.dayLabel(
                    dayName,
                    date,
                    day.category ? t.aqi.categories[day.category].label : t.common.noData,
                    range,
                    risk ? t.smog.levels[risk.level].label : null,
                  )}
                >
                  <span>
                    <span className="block font-semibold">{dayName}</span>
                    <span className="block text-xs text-muted">{date}</span>
                  </span>
                  <span className="flex items-center gap-2 justify-self-end lg:hidden">
                    <span className="num text-sm text-muted">{range}</span>
                    <TrendIcon trend={day.trend} />
                    <Icon name="chevronRight" size={18} className="text-muted rtl:-scale-x-100" />
                  </span>
                  <span className="col-span-2 flex flex-wrap items-center gap-2">
                    {day.category ? (
                      <AqiBadge categoryId={day.category} size="sm" />
                    ) : (
                      <AqiBadge aqi={null} size="sm" />
                    )}
                    {risk ? <SmogLevelChip level={risk.level} size="sm" withLabel /> : null}
                  </span>
                  <span className="hidden items-center gap-2 lg:mt-auto lg:flex">
                    <span className="num text-sm text-muted">{range}</span>
                    <TrendIcon trend={day.trend} />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted">{t.forecast.noDaily}</p>
      )}
      <DaySheet
        day={openDay}
        risk={openDay ? (smogByDay.get(openDay.dateKey) ?? null) : null}
        onClose={() => setOpenKey(null)}
      />
    </Card>
  )
}
