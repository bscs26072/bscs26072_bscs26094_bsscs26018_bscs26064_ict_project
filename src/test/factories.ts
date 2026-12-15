import type { HourPoint, PollutantValues, WeatherValues } from '../lib/series'
import { hourMs } from '../lib/time'

/*
  small helpers that build hour lists for the tests.
  pkMidnight gives the utc moment of 00:00 pakistan time for a date, so tests do not
  depend on the time zone of the computer running them.
*/

export function pkMidnight(date: string): number {
  return Date.parse(`${date}T00:00:00+05:00`)
}

const noPollutants: PollutantValues = {
  pm25: null,
  pm10: null,
  no2: null,
  o3: null,
  so2: null,
  co: null,
}

export const calmWeather: WeatherValues = {
  temp: 12,
  rh: 50,
  wind: 10,
  windDir: 270,
  blh: 800,
  vis: 15000,
  precip: 0,
  pressure: 1012,
}

export function makeHour(t: number, overrides: Partial<HourPoint> = {}): HourPoint {
  return {
    t,
    aqi: null,
    aqiSource: 'missing',
    pollutants: { ...noPollutants },
    sub: { ...noPollutants },
    dominant: null,
    weather: null,
    ...overrides,
  }
}

/* one value per hour from start, each made by the callback */
export function makeHours(
  start: number,
  count: number,
  build: (hourIndex: number, t: number) => Partial<HourPoint>,
) {
  return Array.from({ length: count }, (_, i) =>
    makeHour(start + i * hourMs, build(i, start + i * hourMs)),
  )
}
