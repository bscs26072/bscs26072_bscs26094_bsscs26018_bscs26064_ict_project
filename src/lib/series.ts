import type { AirQualityResponse, WeatherResponse } from '../api/schemas'
import { dominantPollutant, pm10ToAqi, pm25ToAqi, type PollutantId } from './aqi'
import { floorToHour, hourMs } from './time'

/*
  turns the raw api answers into one clean list of hours that the screens can use.
  the rules for missing data are:
  1. use the model us aqi when it is there.
  2. if it is null, work it out ourselves from pm2.5 and pm10. like open-meteo, we use
     the average of the 24 hours before that hour (when at least 18 of them have a
     value), otherwise the single hour. with real open-meteo data this gives the same
     particle sub index as the api, give or take 1 (see src/test/realFixtures.test.ts).
  3. if a gap is still left and it is 3 hours or shorter, draw a straight line across
     it and mark those hours as estimated.
  4. longer gaps stay empty and the chart shows a break, so nothing is invented.
*/

export interface PollutantValues {
  pm25: number | null
  pm10: number | null
  no2: number | null
  o3: number | null
  so2: number | null
  co: number | null
}

export interface WeatherValues {
  temp: number | null
  rh: number | null
  wind: number | null
  windDir: number | null
  blh: number | null
  vis: number | null
  precip: number | null
  pressure: number | null
}

export type AqiSource = 'model' | 'computed' | 'interpolated' | 'missing'

export interface HourPoint {
  t: number
  aqi: number | null
  aqiSource: AqiSource
  pollutants: PollutantValues
  sub: PollutantValues
  dominant: PollutantId | null
  weather: WeatherValues | null
}

export interface CurrentConditions {
  t: number
  aqi: number | null
  aqiSource: AqiSource
  pollutants: PollutantValues
  dominant: PollutantId | null
  pm25Avg24h: number | null
  weather: {
    temp: number | null
    rh: number | null
    wind: number | null
    windDir: number | null
  } | null
}

export interface CityModel {
  points: HourPoint[]
  current: CurrentConditions
  hasWeather: boolean
}

export const maxInterpolationGap = 3
const minHoursForAverage = 18

function at(array: readonly (number | null)[] | undefined, index: number): number | null {
  const value = array?.[index]
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function mean(values: number[]): number | null {
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null
}

export function buildHourPoints(aq: AirQualityResponse, wx: WeatherResponse | null): HourPoint[] {
  const h = aq.hourly
  const weatherIndex = new Map<number, number>()
  wx?.hourly.time.forEach((seconds, i) => weatherIndex.set(seconds * 1000, i))

  const points: HourPoint[] = h.time.map((seconds, i) => {
    const t = seconds * 1000
    const wi = weatherIndex.get(t)
    const w = wx?.hourly
    const weather: WeatherValues | null =
      wi === undefined || !w
        ? null
        : {
            temp: at(w.temperature_2m, wi),
            rh: at(w.relative_humidity_2m, wi),
            wind: at(w.wind_speed_10m, wi),
            windDir: at(w.wind_direction_10m, wi),
            blh: at(w.boundary_layer_height, wi),
            vis: at(w.visibility, wi),
            precip: at(w.precipitation, wi),
            pressure: at(w.surface_pressure, wi),
          }
    const sub: PollutantValues = {
      pm25: at(h.us_aqi_pm2_5, i),
      pm10: at(h.us_aqi_pm10, i),
      no2: at(h.us_aqi_nitrogen_dioxide, i),
      o3: at(h.us_aqi_ozone, i),
      so2: at(h.us_aqi_sulphur_dioxide, i),
      co: at(h.us_aqi_carbon_monoxide, i),
    }
    const modelAqi = at(h.us_aqi, i)
    return {
      t,
      aqi: modelAqi,
      aqiSource: modelAqi == null ? 'missing' : 'model',
      pollutants: {
        pm25: at(h.pm2_5, i),
        pm10: at(h.pm10, i),
        no2: at(h.nitrogen_dioxide, i),
        o3: at(h.ozone, i),
        so2: at(h.sulphur_dioxide, i),
        co: at(h.carbon_monoxide, i),
      },
      sub,
      dominant: dominantPollutant(sub),
      weather,
    }
  })

  points.sort((a, b) => a.t - b.t)
  fillComputedAqi(points)
  interpolateShortGaps(points)
  return points
}

/*
  rolling mean of a pollutant over a 24 hour window.
  with includeCurrent the window is the 24 hours ending with hour i (used for the who
  comparison). without it the window is the 24 hours before hour i, which is how
  open-meteo builds the particle part of us_aqi.
*/
export function trailingMean(
  points: readonly HourPoint[],
  index: number,
  key: keyof PollutantValues,
  hours = 24,
  includeCurrent = true,
): { value: number | null; count: number } {
  const end = includeCurrent ? points[index].t : points[index].t - hourMs
  const values: number[] = []
  for (let j = index; j >= 0; j--) {
    const t = points[j].t
    if (t > end) continue
    if (end - t >= hours * hourMs) break
    const v = points[j].pollutants[key]
    if (v != null) values.push(v)
  }
  return { value: mean(values), count: values.length }
}

/* step 2 of the rules above: our own epa calculation when the model aqi is missing */
export function fillComputedAqi(points: HourPoint[]): void {
  points.forEach((point, i) => {
    if (point.aqi != null) return
    const pm25Avg = trailingMean(points, i, 'pm25', 24, false)
    const pm10Avg = trailingMean(points, i, 'pm10', 24, false)
    const pm25 = pm25Avg.count >= minHoursForAverage ? pm25Avg.value : point.pollutants.pm25
    const pm10 = pm10Avg.count >= minHoursForAverage ? pm10Avg.value : point.pollutants.pm10
    const pm25Aqi = pm25ToAqi(pm25)
    const pm10Aqi = pm10ToAqi(pm10)
    if (pm25Aqi == null && pm10Aqi == null) return
    point.aqi = Math.max(pm25Aqi ?? 0, pm10Aqi ?? 0)
    point.aqiSource = 'computed'
    if (!point.dominant) point.dominant = (pm25Aqi ?? -1) >= (pm10Aqi ?? -1) ? 'pm25' : 'pm10'
  })
}

/* step 3 of the rules above: straight line across short gaps only */
export function interpolateShortGaps(points: HourPoint[], maxGap = maxInterpolationGap): void {
  let i = 0
  while (i < points.length) {
    if (points[i].aqi != null) {
      i++
      continue
    }
    const start = i
    while (i < points.length && points[i].aqi == null) i++
    const end = i
    const before = points[start - 1]
    const after = points[end]
    const gap = end - start
    if (before?.aqi != null && after?.aqi != null && gap <= maxGap) {
      for (let k = start; k < end; k++) {
        const ratio = (points[k].t - before.t) / (after.t - before.t)
        points[k].aqi = Math.round(before.aqi + (after.aqi - before.aqi) * ratio)
        points[k].aqiSource = 'interpolated'
      }
    }
  }
}

/* index of the hour that contains the given moment, or -1 */
export function indexAt(points: readonly HourPoint[], ms: number): number {
  const hour = floorToHour(ms)
  let found = -1
  for (let i = 0; i < points.length; i++) {
    if (points[i].t <= hour) found = i
    else break
  }
  return found
}

export function buildCurrent(
  aq: AirQualityResponse,
  wx: WeatherResponse | null,
  points: readonly HourPoint[],
  nowMs: number,
): CurrentConditions {
  const index = indexAt(points, nowMs)
  const hour = index >= 0 ? points[index] : null
  const c = aq.current
  const num = (v: number | null | undefined) =>
    typeof v === 'number' && Number.isFinite(v) ? v : null

  const pollutants: PollutantValues = {
    pm25: num(c?.pm2_5) ?? hour?.pollutants.pm25 ?? null,
    pm10: num(c?.pm10) ?? hour?.pollutants.pm10 ?? null,
    no2: num(c?.nitrogen_dioxide) ?? hour?.pollutants.no2 ?? null,
    o3: num(c?.ozone) ?? hour?.pollutants.o3 ?? null,
    so2: num(c?.sulphur_dioxide) ?? hour?.pollutants.so2 ?? null,
    co: num(c?.carbon_monoxide) ?? hour?.pollutants.co ?? null,
  }
  const sub: PollutantValues = {
    pm25: num(c?.us_aqi_pm2_5),
    pm10: num(c?.us_aqi_pm10),
    no2: num(c?.us_aqi_nitrogen_dioxide),
    o3: num(c?.us_aqi_ozone),
    so2: num(c?.us_aqi_sulphur_dioxide),
    co: num(c?.us_aqi_carbon_monoxide),
  }

  let aqi = num(c?.us_aqi)
  let aqiSource: AqiSource = aqi == null ? 'missing' : 'model'
  if (aqi == null && hour?.aqi != null) {
    aqi = hour.aqi
    aqiSource = hour.aqiSource
  }

  const avg = index >= 0 ? trailingMean(points, index, 'pm25') : { value: null, count: 0 }
  const w = wx?.current
  const hourWeather = hour?.weather ?? null
  const weather =
    w || hourWeather
      ? {
          temp: num(w?.temperature_2m) ?? hourWeather?.temp ?? null,
          rh: num(w?.relative_humidity_2m) ?? hourWeather?.rh ?? null,
          wind: num(w?.wind_speed_10m) ?? hourWeather?.wind ?? null,
          windDir: num(w?.wind_direction_10m) ?? hourWeather?.windDir ?? null,
        }
      : null

  return {
    t: c?.time ? c.time * 1000 : (hour?.t ?? nowMs),
    aqi,
    aqiSource,
    pollutants,
    dominant: dominantPollutant(sub) ?? hour?.dominant ?? null,
    pm25Avg24h: avg.count >= 12 ? avg.value : null,
    weather,
  }
}

export function buildCityModel(
  aq: AirQualityResponse,
  wx: WeatherResponse | null,
  nowMs: number,
): CityModel {
  const points = buildHourPoints(aq, wx)
  return {
    points,
    current: buildCurrent(aq, wx, points, nowMs),
    hasWeather: !!wx && points.some((p) => p.weather != null),
  }
}
