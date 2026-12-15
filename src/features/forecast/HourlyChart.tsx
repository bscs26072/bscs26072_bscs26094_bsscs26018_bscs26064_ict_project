import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { AqiBadge } from '../../components/ui'
import { useElementWidth } from '../../hooks/useElementWidth'
import { useT } from '../../hooks/useT'
import type { Strings } from '../../i18n'
import { aqiCategories, categoryFor, displayAqi, pollutantIds } from '../../lib/aqi'
import {
  bestTimeSentence,
  next24Hours,
  niceAxisMax,
  past48Hours,
  peakNext24,
  type BestWindow,
} from '../../lib/forecast'
import type { HourPoint } from '../../lib/series'
import {
  floorToHour,
  formatPkTime,
  formatPkWeekday,
  hourMs,
  pkDateKey,
  pkHour,
  relativeDayLabel,
} from '../../lib/time'
import { formatPm } from '../../lib/units'

/*
  hourly aqi chart drawn with plain svg (no chart library, to keep the app small).
  - the next 24 hours are a solid line, the 48 hours before are dashed and faint.
  - the background has a band for each epa category.
  - the best two hour window is shaded, and a line marks the current time.
  - on narrow screens the chart scrolls sideways and starts at "now".
  - hover, tap or use the arrow keys to read any hour. the readout above the chart
    gives the exact value, time and the level of every pollutant.
  - the time axis runs left to right in urdu too, like a number line, so only the
    words around the chart follow the right to left layout.
*/

const minPxPerHour = 13
const plotHeight = 180
const topPad = 22
const bottomPad = 26
const padX = 10
const axisWidth = 34
const chartHeight = topPad + plotHeight + bottomPad

/* splits a list of hours into runs without missing values or time holes */
function segments(list: readonly HourPoint[]): HourPoint[][] {
  const out: HourPoint[][] = []
  let current: HourPoint[] = []
  for (const p of list) {
    if (p.aqi == null) {
      if (current.length) out.push(current)
      current = []
      continue
    }
    if (current.length && p.t - current[current.length - 1].t > hourMs) {
      out.push(current)
      current = []
    }
    current.push(p)
  }
  if (current.length) out.push(current)
  return out
}

function hourLabel(t: number, nowMs: number, i18n: Strings): string {
  return `${relativeDayLabel(pkDateKey(t), nowMs, t, i18n)} ${formatPkTime(t)}`
}

export function HourlyChart({
  points,
  now,
  best,
}: {
  points: readonly HourPoint[]
  now: number
  best: BestWindow | null
}) {
  const i18n = useT()
  const [viewportRef, viewportWidth] = useElementWidth<HTMLDivElement>(320)
  const svgRef = useRef<SVGSVGElement>(null)
  const keyboardMove = useRef(false)

  const past = useMemo(() => past48Hours(points, now), [points, now])
  const next = useMemo(() => next24Hours(points, now), [points, now])
  const series = useMemo(() => [...past, ...next], [past, next])
  const nowIndex = Math.min(past.length, Math.max(0, series.length - 1))
  const [selected, setSelected] = useState<number | null>(null)
  const active = selected == null ? nowIndex : Math.min(selected, series.length - 1)

  const t0 = series[0]?.t ?? floorToHour(now)
  const spanHours = series.length > 1 ? (series[series.length - 1].t - t0) / hourMs : 1
  const innerWidth = Math.max(viewportWidth - padX * 2, spanHours * minPxPerHour)
  const pxPerHour = innerWidth / spanHours
  const width = innerWidth + padX * 2
  const x = (t: number) => padX + ((t - t0) / hourMs) * pxPerHour

  const known = series.map((p) => p.aqi).filter((v): v is number => v != null)
  const yMax = niceAxisMax(known.length ? Math.max(...known) : 100)
  const y = (v: number) => topPad + plotHeight - (Math.min(v, yMax) / yMax) * plotHeight
  const ticks = [0, 50, 100, 150, 200, 300, 500].filter((v) => v <= yMax)

  /* start the scrolled view just before "now", so the next 24 hours are in sight */
  const firstFutureT = next[0]?.t
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport || firstFutureT == null) return
    viewport.scrollLeft = Math.max(0, x(firstFutureT) - viewport.clientWidth * 0.12)
    /* x only depends on the values listed here */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstFutureT, width, t0, viewportRef])

  /* keep the hour chosen with the keyboard in view */
  useEffect(() => {
    if (!keyboardMove.current) return
    keyboardMove.current = false
    const viewport = viewportRef.current
    const point = series[active]
    if (!viewport || !point) return
    const px = x(point.t)
    if (px < viewport.scrollLeft + 24) viewport.scrollLeft = px - 48
    else if (px > viewport.scrollLeft + viewport.clientWidth - 24)
      viewport.scrollLeft = px - viewport.clientWidth + 48
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  if (!next.length) {
    return <p className="py-8 text-center text-sm text-muted">{i18n.forecast.noHourly}</p>
  }

  const indexFromClientX = (clientX: number): number => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return active
    const target = t0 + ((clientX - rect.left - padX) / pxPerHour) * hourMs
    let bestIndex = 0
    let bestDistance = Infinity
    series.forEach((p, i) => {
      const distance = Math.abs(p.t - target)
      if (distance < bestDistance) {
        bestDistance = distance
        bestIndex = i
      }
    })
    return bestIndex
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = series.length - 1
    const moves: Record<string, number> = {
      ArrowLeft: active - 1,
      ArrowRight: active + 1,
      PageUp: active - 6,
      PageDown: active + 6,
      Home: 0,
      End: last,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    keyboardMove.current = true
    setSelected(Math.min(last, Math.max(0, moves[event.key])))
  }

  const point = series[active]
  const isPast = point.t < (next[0]?.t ?? Infinity)
  const pastPath = segments(next.length ? [...past, next[0]] : past)
  const futurePath = segments(next)
  const toPath = (seg: HourPoint[]) =>
    seg
      .map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.aqi as number).toFixed(1)}`)
      .join('')
  const nowX = x(now)
  const peak = peakNext24(points, now)
  const nextValues = next.map((p) => p.aqi).filter((v): v is number => v != null)

  const summary = nextValues.length
    ? i18n.forecast.summary(
        displayAqi(Math.min(...nextValues)),
        displayAqi(Math.max(...nextValues)),
        peak ? hourLabel(peak.t, now, i18n) : null,
        best ? bestTimeSentence(best, now, i18n) : null,
      )
    : i18n.forecast.noValues

  const pointLabel = hourLabel(point.t, now, i18n)
  const valueText =
    point.aqi == null
      ? i18n.forecast.valueNoData(pointLabel)
      : i18n.forecast.valueText(
          pointLabel,
          displayAqi(point.aqi),
          i18n.aqi.categories[categoryFor(point.aqi).id].label,
        )

  return (
    <div>
      <p className="sr-only">{summary}</p>

      {/* the readout for the chosen hour */}
      <div className="mb-3 min-h-[7.5rem] rounded-2xl border border-line p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">
            {pointLabel} <span className="font-normal text-muted">{i18n.common.pkt}</span>
            {isPast ? (
              <span className="ms-2 text-xs font-medium text-muted">{i18n.forecast.past}</span>
            ) : null}
            {active === nowIndex ? (
              <span className="ms-2 text-xs font-medium text-muted">{i18n.forecast.now}</span>
            ) : null}
          </p>
          <AqiBadge aqi={point.aqi} size="sm" showValue />
        </div>
        <p className="mt-1 text-xs text-muted">{i18n.forecast.source[point.aqiSource]}</p>
        <dl className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1.5 sm:grid-cols-6">
          {pollutantIds.map((id) => {
            const value = point.pollutants[id]
            const sub = point.sub[id]
            const main = point.dominant === id
            return (
              <div key={id} className="min-w-0">
                <dt className={`text-[0.7rem] ${main ? 'font-bold text-ink' : 'text-muted'}`}>
                  {i18n.aqi.pollutants[id].label}
                  {main ? i18n.forecast.mainSuffix : ''}
                </dt>
                <dd className="num text-xs">
                  <span dir="ltr">
                    {formatPm(value)}
                    <span className="text-muted">{'\u00A0'}µg/m³</span>
                  </span>
                  {sub != null ? (
                    <span className="block text-[0.7rem] text-muted">
                      {i18n.forecast.index(Math.round(sub))}
                    </span>
                  ) : null}
                </dd>
              </div>
            )
          })}
        </dl>
        <p className="mt-2 text-[0.7rem] text-muted">{i18n.forecast.pmIndexNote}</p>
      </div>

      <div className="flex" dir="ltr">
        {/* y axis, outside the scrolling area so it always stays visible */}
        <svg width={axisWidth} height={chartHeight} className="shrink-0" aria-hidden="true">
          {ticks.map((v) => (
            <text
              key={v}
              x={axisWidth - 6}
              y={y(v) + 3.5}
              textAnchor="end"
              className="num fill-[var(--ink-muted)] text-[10px]"
            >
              {v}
            </text>
          ))}
        </svg>

        <div
          ref={viewportRef}
          className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain rounded-xl"
          role="slider"
          tabIndex={0}
          aria-label={i18n.forecast.sliderLabel}
          aria-valuemin={0}
          aria-valuemax={series.length - 1}
          aria-valuenow={active}
          aria-valuetext={valueText}
          onKeyDown={onKeyDown}
        >
          <svg
            ref={svgRef}
            width={width}
            height={chartHeight}
            className="block"
            aria-hidden="true"
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse') setSelected(indexFromClientX(e.clientX))
            }}
            onClick={(e) => setSelected(indexFromClientX(e.clientX))}
          >
            {/* category bands */}
            {aqiCategories.map((c, i) => {
              const low = i === 0 ? 0 : (aqiCategories[i - 1].max as number)
              if (low >= yMax) return null
              const high = Math.min(c.max ?? yMax, yMax)
              return (
                <rect
                  key={c.id}
                  x={0}
                  width={width}
                  y={y(high)}
                  height={y(low) - y(high)}
                  fill={c.color}
                  fillOpacity={0.16}
                />
              )
            })}
            {ticks.map((v) => (
              <line
                key={v}
                x1={0}
                x2={width}
                y1={y(v)}
                y2={y(v)}
                stroke="var(--line)"
                strokeDasharray="2 4"
              />
            ))}

            {/* best time window */}
            {best ? (
              <g>
                <rect
                  x={x(best.start)}
                  width={Math.max(2, x(best.end) - x(best.start))}
                  y={topPad}
                  height={plotHeight}
                  fill="var(--accent)"
                  fillOpacity={0.16}
                />
                <text
                  x={(x(best.start) + x(best.end)) / 2}
                  y={topPad - 7}
                  textAnchor="middle"
                  className="fill-[var(--ink)] text-[10px] font-semibold"
                >
                  {i18n.forecast.best}
                </text>
              </g>
            ) : null}

            {/* the past, faint and dashed */}
            {pastPath.map((seg, i) => (
              <path
                key={`p${i}`}
                d={toPath(seg)}
                fill="none"
                stroke="var(--ink)"
                strokeOpacity={0.4}
                strokeWidth={1.6}
                strokeDasharray="4 4"
                strokeLinejoin="round"
              />
            ))}
            {/* the forecast */}
            {futurePath.map((seg, i) =>
              seg.length > 1 ? (
                <path
                  key={`f${i}`}
                  d={toPath(seg)}
                  fill="none"
                  stroke="var(--ink)"
                  strokeOpacity={0.85}
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ) : (
                <circle
                  key={`f${i}`}
                  cx={x(seg[0].t)}
                  cy={y(seg[0].aqi as number)}
                  r={2.5}
                  fill="var(--ink)"
                />
              ),
            )}
            {/* hollow dots mark hours estimated across a short gap */}
            {series.map((p) =>
              p.aqiSource === 'interpolated' && p.aqi != null ? (
                <circle
                  key={`i${p.t}`}
                  cx={x(p.t)}
                  cy={y(p.aqi)}
                  r={3}
                  fill="var(--surface-solid)"
                  stroke="var(--ink)"
                  strokeWidth={1.4}
                />
              ) : null,
            )}

            {/* now */}
            <line
              x1={nowX}
              x2={nowX}
              y1={topPad - 2}
              y2={topPad + plotHeight}
              stroke="var(--ink)"
              strokeOpacity={0.55}
            />
            <text
              x={nowX}
              y={topPad - 7}
              textAnchor="middle"
              className="fill-[var(--ink)] text-[10px] font-semibold"
            >
              {best && Math.abs(x(best.start) - nowX) < 30 ? '' : i18n.forecast.nowMarker}
            </text>
            {past.length ? (
              <text x={padX} y={topPad - 7} className="fill-[var(--ink-muted)] text-[10px]">
                {i18n.forecast.pastMarker}
              </text>
            ) : null}

            {/* x axis: a label every 6 hours, the day name at midnight */}
            {series.map((p) => {
              const hour = pkHour(p.t)
              if (hour % 6 !== 0) return null
              return (
                <g key={`t${p.t}`}>
                  <line
                    x1={x(p.t)}
                    x2={x(p.t)}
                    y1={topPad + plotHeight}
                    y2={topPad + plotHeight + 4}
                    stroke="var(--ink-muted)"
                  />
                  <text
                    x={x(p.t)}
                    y={chartHeight - 8}
                    textAnchor="middle"
                    className={`num text-[10px] ${hour === 0 ? 'fill-[var(--ink)] font-semibold' : 'fill-[var(--ink-muted)]'}`}
                  >
                    {hour === 0
                      ? formatPkWeekday(p.t, 'short', i18n.meta.locale)
                      : formatPkTime(p.t)}
                  </text>
                </g>
              )
            })}

            {/* the chosen hour */}
            {point.aqi != null ? (
              <g>
                <line
                  x1={x(point.t)}
                  x2={x(point.t)}
                  y1={topPad}
                  y2={topPad + plotHeight}
                  stroke="var(--ink)"
                  strokeOpacity={0.35}
                  strokeDasharray="3 3"
                />
                <circle
                  cx={x(point.t)}
                  cy={y(point.aqi)}
                  r={6}
                  fill={categoryFor(point.aqi).color}
                  stroke="var(--ink)"
                  strokeWidth={2}
                />
              </g>
            ) : null}
          </svg>
        </div>
      </div>

      <ul
        className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted"
        aria-label={i18n.forecast.legendLabel}
      >
        <li className="flex items-center gap-1.5">
          <svg width="18" height="6" aria-hidden="true">
            <line x1="0" x2="18" y1="3" y2="3" stroke="var(--ink)" strokeWidth="2.2" />
          </svg>
          {i18n.forecast.legendForecast}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="18" height="6" aria-hidden="true">
            <line
              x1="0"
              x2="18"
              y1="3"
              y2="3"
              stroke="var(--ink)"
              strokeOpacity="0.45"
              strokeWidth="1.6"
              strokeDasharray="4 3"
            />
          </svg>
          {i18n.forecast.legendPast}
        </li>
        <li className="flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-4 rounded-sm bg-[var(--accent)] opacity-30"
            aria-hidden="true"
          />
          {i18n.forecast.legendBest}
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="10" height="10" aria-hidden="true">
            <circle cx="5" cy="5" r="3.5" fill="none" stroke="var(--ink)" strokeWidth="1.4" />
          </svg>
          {i18n.forecast.legendEstimated}
        </li>
      </ul>
    </div>
  )
}
