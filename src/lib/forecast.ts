import { en, type Strings } from '../i18n/en'
import { aqiCategories, categoryFor, type AqiCategoryId, type PollutantId } from './aqi'
import { indexAt, type HourPoint } from './series'
import { dayMs, formatPkTime, hourMs, pkDateKey, pkHour } from './time'

/*
  helpers that read the hourly list and answer simple questions:
  what does the next day look like, what is each day like, and when is the
  cleanest time to go outside.
*/

export function hoursBetween(
  points: readonly HourPoint[],
  fromMs: number,
  toMs: number,
): HourPoint[] {
  return points.filter((p) => p.t >= fromMs && p.t < toMs)
}

/* the next 24 hours starting with the current hour */
export function next24Hours(points: readonly HourPoint[], nowMs: number): HourPoint[] {
  const i = indexAt(points, nowMs)
  const start = i >= 0 ? points[i].t : nowMs
  return hoursBetween(points, start, start + dayMs)
}

/* the 48 hours before the current hour, shown faintly for context */
export function past48Hours(points: readonly HourPoint[], nowMs: number): HourPoint[] {
  const i = indexAt(points, nowMs)
  const start = i >= 0 ? points[i].t : nowMs
  return hoursBetween(points, start - 2 * dayMs, start)
}

export interface BestWindow {
  start: number
  end: number
  meanAqi: number
  daytime: boolean
}

/*
  the best time to go outside is the 2 hour window in the next 24 hours with the
  lowest average aqi. daytime windows (07:00 to 19:00 pakistan time) are preferred,
  night windows are only used when no daytime window has data.
*/
export function bestTimeWindow(
  points: readonly HourPoint[],
  nowMs: number,
  options: { windowHours?: number; dayStartHour?: number; dayEndHour?: number } = {},
): BestWindow | null {
  const windowHours = options.windowHours ?? 2
  const dayStart = options.dayStartHour ?? 7
  const dayEnd = options.dayEndHour ?? 19
  const hours = next24Hours(points, nowMs)
  let bestDay: BestWindow | null = null
  let bestAny: BestWindow | null = null

  for (let i = 0; i + windowHours <= hours.length; i++) {
    const slice = hours.slice(i, i + windowHours)
    if (slice.some((p) => p.aqi == null)) continue
    /* the hours must follow each other with no hole in between */
    if (slice[slice.length - 1].t - slice[0].t !== (windowHours - 1) * hourMs) continue
    const meanAqi = slice.reduce((sum, p) => sum + (p.aqi as number), 0) / windowHours
    const startHour = pkHour(slice[0].t)
    const endHour = startHour + windowHours
    const daytime = startHour >= dayStart && endHour <= dayEnd
    const window = { start: slice[0].t, end: slice[0].t + windowHours * hourMs, meanAqi, daytime }
    if (!bestAny || meanAqi < bestAny.meanAqi) bestAny = window
    if (daytime && (!bestDay || meanAqi < bestDay.meanAqi)) bestDay = window
  }
  return bestDay ?? bestAny
}

/* one plain sentence for the best time card and the forecast screen */
export function bestTimeSentence(best: BestWindow, nowMs: number, t: Strings = en): string {
  const sameDay = pkDateKey(best.start) === pkDateKey(nowMs)
  const when = t.forecast.bestWhen(sameDay, formatPkTime(best.start), formatPkTime(best.end))
  if (best.meanAqi > 200) return t.forecast.bestVeryUnhealthy(when)
  if (best.meanAqi > 150) return t.forecast.bestUnhealthy(when)
  return t.forecast.bestPlain(when, best.daytime)
}

export type Trend = 'worse' | 'better' | 'steady'

export interface DaySummary {
  dateKey: string
  sampleMs: number
  minAqi: number | null
  maxAqi: number | null
  meanAqi: number | null
  category: AqiCategoryId | null
  dominantPollutant: PollutantId | null
  hoursWithData: number
  trend: Trend | null
  hours: HourPoint[]
}

/* groups hours into pakistan calendar days */
export function groupByDay(points: readonly HourPoint[]): Map<string, HourPoint[]> {
  const days = new Map<string, HourPoint[]>()
  for (const p of points) {
    const key = pkDateKey(p.t)
    const list = days.get(key)
    if (list) list.push(p)
    else days.set(key, [p])
  }
  return days
}

function mostCommon<T>(values: T[], rank: (v: T) => number): T | null {
  const counts = new Map<T, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  let best: T | null = null
  let bestCount = 0
  for (const [value, count] of counts) {
    /* on a tie the worse category wins, to stay on the safe side */
    if (count > bestCount || (count === bestCount && best !== null && rank(value) > rank(best))) {
      best = value
      bestCount = count
    }
  }
  return best
}

const categoryRank = (id: AqiCategoryId) => aqiCategories.findIndex((c) => c.id === id)

/*
  daily cards for today and the following days.
  the category of a day is the one that covers the most hours, and the trend
  compares the average aqi with the day before (more than 10 percent change counts).
*/
export function dailySummaries(
  points: readonly HourPoint[],
  nowMs: number,
  dayCount = 5,
): DaySummary[] {
  const groups = groupByDay(points)
  const todayKey = pkDateKey(nowMs)
  const keys = [...groups.keys()].sort()
  const result: DaySummary[] = []
  let previousMean: number | null = null

  for (const key of keys) {
    const hours = groups.get(key) ?? []
    const values = hours.map((p) => p.aqi).filter((v): v is number => v != null)
    const meanAqi = values.length ? values.reduce((s, v) => s + v, 0) / values.length : null
    if (key >= todayKey && result.length < dayCount) {
      let trend: Trend | null = null
      if (meanAqi != null && previousMean != null && previousMean > 0) {
        const change = (meanAqi - previousMean) / previousMean
        trend = change > 0.1 ? 'worse' : change < -0.1 ? 'better' : 'steady'
      }
      const categories = values.map((v) => categoryFor(v).id)
      const pollutants = hours.map((p) => p.dominant).filter((v): v is PollutantId => v != null)
      result.push({
        dateKey: key,
        sampleMs: hours[Math.floor(hours.length / 2)]?.t ?? nowMs,
        minAqi: values.length ? Math.min(...values) : null,
        maxAqi: values.length ? Math.max(...values) : null,
        meanAqi,
        category: mostCommon(categories, categoryRank),
        dominantPollutant: mostCommon(pollutants, () => 0),
        hoursWithData: values.length,
        trend,
        hours,
      })
    }
    previousMean = meanAqi
  }
  return result
}

/* highest forecast aqi for tomorrow, used by alerts */
export function tomorrowMaxAqi(points: readonly HourPoint[], nowMs: number): number | null {
  const key = pkDateKey(nowMs + dayMs)
  const values = points
    .filter((p) => pkDateKey(p.t) === key)
    .map((p) => p.aqi)
    .filter((v): v is number => v != null)
  return values.length ? Math.max(...values) : null
}

/* a round top value for a chart axis, with a little room above the highest value */
export function niceAxisMax(max: number): number {
  for (const step of [100, 150, 200, 300, 400, 500]) {
    if (max <= step * 0.95) return step
  }
  return Math.ceil((max * 1.05) / 100) * 100
}

/* peak of the next 24 hours, used in the chart summary for screen readers */
export function peakNext24(points: readonly HourPoint[], nowMs: number): HourPoint | null {
  let peak: HourPoint | null = null
  for (const p of next24Hours(points, nowMs)) {
    if (p.aqi != null && (!peak || p.aqi > (peak.aqi as number))) peak = p
  }
  return peak
}
