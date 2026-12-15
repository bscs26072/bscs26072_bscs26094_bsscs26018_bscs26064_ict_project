import { Card, CardTitle } from '../../components/ui'
import { useT } from '../../hooks/useT'
import { whoMultiple, whoPm25Guideline24h } from '../../lib/aqi'
import { formatPm } from '../../lib/units'
import type { CurrentConditions } from '../../lib/series'

/*
  pm2.5 compared with the who guideline. the guideline is for a 24 hour average, so
  the comparison uses the 24 hour average when we have it, and says so. the meter is a
  number line from 0 to 10 times the guideline, so it reads left to right in urdu too,
  and each number keeps its unit on the same side (dir="ltr") in both languages.
*/
export function Pm25Card({ current }: { current: CurrentConditions }) {
  const t = useT()
  const pm25 = current.pollutants.pm25
  const avg = current.pm25Avg24h
  const basis = avg ?? pm25
  const multiple = whoMultiple(basis)
  const meterMax = 10
  const fill = multiple == null ? 0 : Math.min(1, multiple / meterMax)

  return (
    <Card labelledBy="pm-title">
      <CardTitle id="pm-title" icon="particles">
        {t.today.pm25Title}
      </CardTitle>
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <p>
          <span dir="ltr">
            <span className="num text-3xl font-bold tracking-tight">{formatPm(pm25)}</span>
            <span className="ms-1 text-sm text-muted">µg/m³</span>
          </span>{' '}
          <span className="text-sm text-muted">{t.today.pmNow}</span>
        </p>
        {avg != null ? (
          <p>
            <span dir="ltr">
              <span className="num text-xl font-semibold">{formatPm(avg)}</span>
              <span className="ms-1 text-sm text-muted">µg/m³</span>
            </span>{' '}
            <span className="text-sm text-muted">{t.today.pmAverage}</span>
          </p>
        ) : null}
      </div>

      {multiple != null ? (
        <>
          <p className="mt-3 text-[0.95rem] font-medium">
            {multiple <= 1
              ? t.today.withinWho(whoPm25Guideline24h)
              : t.today.timesWho(
                  multiple >= 10 ? String(Math.round(multiple)) : multiple.toFixed(1),
                  whoPm25Guideline24h,
                  avg == null,
                )}
          </p>
          <div className="relative mt-3" dir="ltr">
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
              role="meter"
              aria-label={t.today.meterLabel}
              aria-valuemin={0}
              aria-valuemax={meterMax}
              aria-valuenow={Math.min(meterMax, Number(multiple.toFixed(1)))}
              aria-valuetext={t.today.meterValue(multiple.toFixed(1))}
            >
              <div
                className="h-full rounded-full bg-[var(--ink)]/70 transition-[width] duration-300"
                style={{ width: `${fill * 100}%` }}
              />
            </div>
            <span
              className="absolute top-[-3px] h-4 w-0.5 rounded bg-[var(--ink)]"
              style={{ left: '10%' }}
              aria-hidden="true"
            />
          </div>
          <div
            className="relative mt-1 h-4 text-[0.7rem] whitespace-nowrap text-muted"
            aria-hidden="true"
            dir="ltr"
          >
            <span className="absolute -translate-x-1/2" style={{ left: '10%' }} dir={t.meta.dir}>
              {t.today.meterWho}
            </span>
            <span className="absolute -translate-x-1/2" style={{ left: '50%' }} dir={t.meta.dir}>
              {t.today.meterFive}
            </span>
            <span className="absolute right-0" dir={t.meta.dir}>
              {t.today.meterTen}
            </span>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted">{t.today.noPm25}</p>
      )}
      {current.pollutants.pm10 != null ? (
        <p className="mt-3 text-sm text-muted">
          {t.today.pm10}{' '}
          <span dir="ltr">
            <span className="num font-semibold text-ink">{formatPm(current.pollutants.pm10)}</span>
            {'\u00A0'}µg/m³
          </span>
        </p>
      ) : null}
    </Card>
  )
}
