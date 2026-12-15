import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { openAqTarget } from '../../api/openaq'
import {
  buildAirQualityUrl,
  buildWeatherUrl,
  parseAirQuality,
  parseWeather,
} from '../api/openMeteo'
import { buildLocationsUrl, requestNearestPm25 } from '../api/openaq'
import {
  openAqLatestItemSchema,
  openAqListSchema,
  openAqLocationSchema,
  parseItems,
} from '../api/schemas'
import { pm10ToAqi, pm25ToAqi } from '../lib/aqi'
import { bestTimeWindow, dailySummaries } from '../lib/forecast'
import { buildCityModel, buildHourPoints, trailingMean } from '../lib/series'
import { computeSmogRisk } from '../lib/smogRisk'
import { hourMs, pkDateKey, pkHour } from '../lib/time'

/*
  tests with real answers saved by scripts/capture-fixtures.mjs (npm run
  fixtures:capture). they prove that the zod schemas accept the real shapes and that
  our own epa calculation gives the same particle index as the api.
  the openaq part only runs when openaq answers were saved, which needs a key
  (OPENAQ_API_KEY in .env), so it is skipped until you capture them yourself.
*/

interface ManifestEntry {
  kind: string
  file: string
  url: string
  place: { id: string; lat: number; lon: number }
}

const dir = fileURLToPath(new URL('./fixtures/real/', import.meta.url))
const manifestPath = join(dir, 'manifest.json')
const manifest: { capturedAt: string; files: ManifestEntry[] } | null = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, 'utf8'))
  : null
const entries = manifest?.files ?? []
const load = (file: string): unknown => JSON.parse(readFileSync(join(dir, file), 'utf8'))

const sortedParams = (url: string) =>
  [...new URL(url, 'https://local.test').searchParams.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )

const airEntries = entries.filter((e) => e.kind === 'air-quality')
const pairs = airEntries.map((aq) => ({
  aq,
  wx: entries.find((e) => e.kind === 'weather' && e.place.id === aq.place.id),
}))

describe.skipIf(!manifest)('real Open-Meteo responses', () => {
  it('include at least two cities', () => {
    expect(airEntries.length).toBeGreaterThanOrEqual(2)
  })

  it.each(pairs)(
    'were requested exactly the way the app requests them ($aq.place.id)',
    ({ aq, wx }) => {
      expect(sortedParams(aq.url)).toEqual(sortedParams(buildAirQualityUrl(aq.place)))
      expect(wx).toBeDefined()
      expect(sortedParams(wx!.url)).toEqual(sortedParams(buildWeatherUrl(wx!.place)))
    },
  )

  it.each(pairs)(
    'pass the schemas and use the units the app expects ($aq.place.id)',
    ({ aq, wx }) => {
      const raw = load(aq.file) as { hourly_units: Record<string, string> }
      const air = parseAirQuality(raw)
      expect(raw.hourly_units.time).toBe('unixtime')
      expect(raw.hourly_units.pm2_5).toMatch(/g\/m³$/)
      expect(air.hourly.time).toHaveLength(7 * 24)
      /* the list starts at midnight pakistan time, two days back, in steps of one hour */
      expect(pkHour(air.hourly.time[0] * 1000)).toBe(0)
      expect(air.hourly.time.every((t, i) => i === 0 || t - air.hourly.time[i - 1] === 3600)).toBe(
        true,
      )

      const rawWx = load(wx!.file) as { hourly_units: Record<string, string> }
      const weather = parseWeather(rawWx)
      expect(rawWx.hourly_units).toMatchObject({
        wind_speed_10m: 'km/h',
        boundary_layer_height: 'm',
        visibility: 'm',
        precipitation: 'mm',
      })
      expect(weather.hourly.time).toEqual(air.hourly.time)
    },
  )

  it.each(pairs)(
    'our EPA calculation matches the API particle index within 1 ($aq.place.id)',
    ({ aq }) => {
      const air = parseAirQuality(load(aq.file))
      const points = buildHourPoints(air, null)
      let compared = 0
      for (let i = 24; i < points.length; i++) {
        const pm25 = pm25ToAqi(trailingMean(points, i, 'pm25', 24, false).value)
        const pm10 = pm10ToAqi(trailingMean(points, i, 'pm10', 24, false).value)
        expect(
          Math.abs((pm25 as number) - (air.hourly.us_aqi_pm2_5?.[i] as number)),
        ).toBeLessThanOrEqual(1)
        expect(
          Math.abs((pm10 as number) - (air.hourly.us_aqi_pm10?.[i] as number)),
        ).toBeLessThanOrEqual(1)
        compared++
      }
      expect(compared).toBe(points.length - 24)
    },
  )

  it.each(pairs)('fills a missing model AQI with our own calculation ($aq.place.id)', ({ aq }) => {
    const air = parseAirQuality(load(aq.file))
    const original = air.hourly.us_aqi ?? []
    const broken = {
      ...air,
      hourly: { ...air.hourly, us_aqi: original.map((v, i) => (i >= 60 && i < 64 ? null : v)) },
    }
    const points = buildHourPoints(broken, null)
    for (let i = 60; i < 64; i++) {
      expect(points[i].aqiSource).toBe('computed')
      const particleIndex = Math.max(
        air.hourly.us_aqi_pm2_5?.[i] ?? 0,
        air.hourly.us_aqi_pm10?.[i] ?? 0,
      )
      expect(Math.abs((points[i].aqi as number) - particleIndex)).toBeLessThanOrEqual(1)
    }
    expect(points.filter((p) => p.aqiSource === 'model')).toHaveLength(points.length - 4)
  })

  it.each(pairs)(
    'give a full picture: now, 5 days, smog risk and best time ($aq.place.id)',
    ({ aq, wx }) => {
      const air = parseAirQuality(load(aq.file))
      const weather = parseWeather(load(wx!.file))
      const now = (air.current?.time ?? air.hourly.time[60]) * 1000 + 10 * 60 * 1000
      const model = buildCityModel(air, weather, now)

      expect(model.hasWeather).toBe(true)
      expect(model.current.aqi).toBe(air.current?.us_aqi)
      expect(model.current.dominant).not.toBeNull()
      expect(model.current.weather?.temp).toBe(weather.current?.temperature_2m)
      expect(model.points.every((p) => p.aqi != null && p.weather != null)).toBe(true)

      const days = dailySummaries(model.points, now, 5)
      expect(days).toHaveLength(5)
      expect(days[0].dateKey).toBe(pkDateKey(now))
      for (const day of days) {
        const risk = computeSmogRisk(day.hours)
        expect(risk.factors.every((f) => f.available)).toBe(true)
        expect(risk.limitedData).toBe(false)
        expect(['low', 'elevated', 'high']).toContain(risk.level)
      }

      const best = bestTimeWindow(model.points, now)
      expect(best).not.toBeNull()
      expect(best!.end - best!.start).toBe(2 * hourMs)
    },
  )
})

const openAqLocations = entries.find((e) => e.kind === 'openaq-locations')
const openAqLatest = entries.filter((e) => e.kind === 'openaq-latest')

describe.skipIf(!openAqLocations)('real OpenAQ responses', () => {
  const locations = openAqLocations as ManifestEntry

  it('were requested exactly the way the app requests them', () => {
    const appTarget = openAqTarget(`https://local.test${buildLocationsUrl(locations.place)}`)
    expect(appTarget).not.toBeNull()
    expect(sortedParams(locations.url)).toEqual(sortedParams(appTarget as string))
  })

  it('pass the schemas the app uses', () => {
    const list = openAqListSchema.parse(load(locations.file))
    const stations = parseItems(list.results, openAqLocationSchema)
    if (list.results.length > 0) expect(stations.length).toBeGreaterThan(0)
    for (const entry of openAqLatest) {
      const latest = openAqListSchema.parse(load(entry.file))
      expect(parseItems(latest.results, openAqLatestItemSchema)).toHaveLength(latest.results.length)
    }
  })

  it('give a real reading, or an honest none, at the time they were saved', async () => {
    const latestFiles = new Map(openAqLatest.map((e) => [new URL(e.url).pathname, e.file]))
    const fetchImpl = (async (url: string | URL | Request) => {
      const target = new URL(openAqTarget(`https://local.test${String(url)}`) as string)
      if (target.pathname === '/v3/locations')
        return new Response(JSON.stringify(load(locations.file)))
      const file = latestFiles.get(target.pathname)
      return new Response(JSON.stringify(file ? load(file) : { results: [] }))
    }) as typeof fetch
    const savedAt = Date.parse(manifest?.capturedAt ?? '')
    const reading = await requestNearestPm25(locations.place, undefined, savedAt, {
      fetchImpl,
      isOnline: () => true,
      sleep: async () => undefined,
    })
    if (reading) {
      expect(reading.pm25).toBeGreaterThanOrEqual(0)
      expect(reading.distanceKm).toBeLessThanOrEqual(25)
      expect(savedAt - reading.measuredAt).toBeLessThanOrEqual(6 * hourMs)
    }
  })
})
