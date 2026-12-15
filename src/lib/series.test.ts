import { describe, expect, it } from 'vitest'
import type { AirQualityResponse, WeatherResponse } from '../api/schemas'
import { pkMidnight } from '../test/factories'
import { buildCityModel, buildCurrent, buildHourPoints, indexAt, trailingMean } from './series'
import { hourMs } from './time'

const start = pkMidnight('2026-12-15')
const seconds = (i: number) => (start + i * hourMs) / 1000

/* a small air quality answer with the shape open-meteo sends (timeformat=unixtime) */
function airQuality(
  hours: number,
  fill: (i: number) => Record<string, number | null>,
): AirQualityResponse {
  const keys = [
    'pm2_5',
    'pm10',
    'nitrogen_dioxide',
    'ozone',
    'us_aqi',
    'us_aqi_pm2_5',
    'us_aqi_pm10',
    'us_aqi_ozone',
  ]
  const hourly: Record<string, unknown> = {
    time: Array.from({ length: hours }, (_, i) => seconds(i)),
  }
  for (const key of keys)
    hourly[key] = Array.from({ length: hours }, (_, i) => fill(i)[key] ?? null)
  return { latitude: 31.5, longitude: 74.4, hourly } as AirQualityResponse
}

describe('buildHourPoints', () => {
  it('uses the model AQI when it is there', () => {
    const points = buildHourPoints(
      airQuality(3, () => ({ pm2_5: 80, us_aqi: 164, us_aqi_pm2_5: 164, us_aqi_ozone: 30 })),
      null,
    )
    expect(points.map((p) => [p.aqi, p.aqiSource, p.dominant])).toEqual([
      [164, 'model', 'pm25'],
      [164, 'model', 'pm25'],
      [164, 'model', 'pm25'],
    ])
  })

  it('calculates the AQI from PM2.5 and PM10 when the model AQI is missing', () => {
    const points = buildHourPoints(
      airQuality(2, () => ({ pm2_5: 55.5, pm10: 20, us_aqi: null })),
      null,
    )
    /* fewer than 18 earlier hours, so the single hour value is used: 55.5 µg/m³ is AQI 151 */
    expect(points[1]).toMatchObject({ aqi: 151, aqiSource: 'computed', dominant: 'pm25' })
  })

  it('uses the 24 hours before the hour for the calculation, like open-meteo', () => {
    /* 24 hours at 20 µg/m³, then one hour at 300 with no model aqi */
    const aq = airQuality(25, (i) =>
      i < 24 ? { pm2_5: 20, us_aqi: 72 } : { pm2_5: 300, us_aqi: null },
    )
    const points = buildHourPoints(aq, null)
    /* the average of the 24 hours before is 20 µg/m³, which is AQI 71, so the spike is not used */
    expect(points[24]).toMatchObject({ aqi: 71, aqiSource: 'computed' })
  })

  it('fills gaps of up to 3 hours with a straight line and marks them as estimated', () => {
    const values = [100, null, null, null, 140]
    const points = buildHourPoints(
      airQuality(5, (i) => ({ us_aqi: values[i] })),
      null,
    )
    expect(points.map((p) => p.aqi)).toEqual([100, 110, 120, 130, 140])
    expect(points.slice(1, 4).every((p) => p.aqiSource === 'interpolated')).toBe(true)
  })

  it('leaves longer gaps empty instead of inventing values', () => {
    const values = [100, null, null, null, null, 150]
    const points = buildHourPoints(
      airQuality(6, (i) => ({ us_aqi: values[i] })),
      null,
    )
    expect(points.map((p) => p.aqi)).toEqual([100, null, null, null, null, 150])
    expect(points[2].aqiSource).toBe('missing')
  })

  it('does not fill a gap at the start or end of the data', () => {
    const values = [null, 100, 120, null]
    const points = buildHourPoints(
      airQuality(4, (i) => ({ us_aqi: values[i] })),
      null,
    )
    expect(points.map((p) => p.aqi)).toEqual([null, 100, 120, null])
  })

  it('joins the weather by time, and tolerates missing weather variables', () => {
    const wx = {
      latitude: 31.5,
      longitude: 74.4,
      hourly: {
        time: [seconds(1), seconds(2)],
        temperature_2m: [11, 10],
        wind_speed_10m: [3, null],
      },
    } as WeatherResponse
    const points = buildHourPoints(
      airQuality(3, () => ({ us_aqi: 90 })),
      wx,
    )
    expect(points[0].weather).toBeNull()
    expect(points[1].weather).toMatchObject({ temp: 11, wind: 3, blh: null, vis: null })
    expect(points[2].weather?.wind).toBeNull()
  })
})

describe('trailingMean and indexAt', () => {
  const aq = airQuality(30, (i) => ({ pm2_5: i, us_aqi: 50 }))
  const points = buildHourPoints(aq, null)

  it('averages the 24 hours ending with the hour, or the 24 before it', () => {
    /* hours 6..29 average 17.5, hours 5..28 average 16.5 */
    expect(trailingMean(points, 29, 'pm25').value).toBeCloseTo(17.5)
    expect(trailingMean(points, 29, 'pm25', 24, false).value).toBeCloseTo(16.5)
    expect(trailingMean(points, 29, 'pm25').count).toBe(24)
  })

  it('finds the hour that contains a moment', () => {
    expect(indexAt(points, start + 2.5 * hourMs)).toBe(2)
    expect(indexAt(points, start - 1)).toBe(-1)
  })
})

describe('buildCurrent', () => {
  it('prefers the current block and falls back to the hour values', () => {
    const aq = airQuality(30, () => ({ pm2_5: 40, pm10: 60, us_aqi: 112, us_aqi_pm2_5: 112 }))
    aq.current = { time: seconds(26), us_aqi: 118, pm2_5: 44, us_aqi_pm2_5: 118, us_aqi_pm10: 50 }
    const points = buildHourPoints(aq, null)
    const current = buildCurrent(aq, null, points, start + 26.5 * hourMs)
    expect(current).toMatchObject({ aqi: 118, aqiSource: 'model', dominant: 'pm25' })
    expect(current.pollutants.pm25).toBe(44)
    expect(current.pollutants.pm10).toBe(60)
    expect(current.pm25Avg24h).toBeCloseTo(40)
  })

  it('builds a model with or without weather', () => {
    const aq = airQuality(3, () => ({ us_aqi: 70 }))
    const model = buildCityModel(aq, null, start + hourMs)
    expect(model.hasWeather).toBe(false)
    expect(model.current.aqi).toBe(70)
    expect(model.current.pm25Avg24h).toBeNull()
  })
})
