import { describe, expect, it } from 'vitest'
import { ApiError } from './http'
import { buildAirQualityUrl, buildWeatherUrl, parseAirQuality, parseWeather } from './openMeteo'
import { buildLatestUrl, buildLocationsUrl, requestNearestPm25 } from './openaq'

/*
  shape checks with small hand made answers (clearly not real data).
  the test with saved real api answers is in src/test/realFixtures.test.ts.
*/

const t0 = Date.parse('2026-12-14T19:00:00Z') / 1000

const handMadeAirQuality = {
  latitude: 31.5,
  longitude: 74.40001,
  utc_offset_seconds: 18000,
  timezone: 'Asia/Karachi',
  current_units: { time: 'unixtime', us_aqi: 'USAQI' },
  current: { time: t0, interval: 3600, us_aqi: null, pm2_5: 80.2 },
  hourly: {
    time: [t0, t0 + 3600, t0 + 7200],
    pm2_5: [80.2, null, 75],
    us_aqi: [160, null, 158],
  },
}

describe('Open-Meteo parsing', () => {
  it('accepts nulls, missing variables and extra fields', () => {
    const parsed = parseAirQuality(handMadeAirQuality)
    expect(parsed.hourly.us_aqi).toEqual([160, null, 158])
    expect(parsed.hourly.pm10).toBeUndefined()
    expect(parsed.current?.us_aqi).toBeNull()
  })

  it('rejects a response with the wrong shape', () => {
    expect(() => parseAirQuality({ hourly: { time: ['2026-12-14T00:00'] } })).toThrowError(ApiError)
    try {
      parseAirQuality({ latitude: 1, longitude: 2, hourly: { time: 'nope' } })
    } catch (error) {
      expect((error as ApiError).kind).toBe('invalid_response')
    }
  })

  it('treats an answer with no values at all as no coverage', () => {
    const empty = { ...handMadeAirQuality, hourly: { time: [t0], pm2_5: [null], us_aqi: [null] } }
    expect(() => parseAirQuality(empty)).toThrowError(/No air quality data/)
    try {
      parseAirQuality(empty)
    } catch (error) {
      expect((error as ApiError).kind).toBe('no_coverage')
    }
  })

  it('parses weather with missing variables', () => {
    const parsed = parseWeather({
      latitude: 31.5,
      longitude: 74.4,
      hourly: { time: [t0], visibility: [null] },
    })
    expect(parsed.hourly.visibility).toEqual([null])
    expect(parsed.hourly.boundary_layer_height).toBeUndefined()
  })

  it('asks for every variable the app needs, in Pakistan time, as unix seconds', () => {
    const aq = new URL(buildAirQualityUrl({ lat: 31.5204, lon: 74.3587 }))
    expect(aq.origin + aq.pathname).toBe('https://air-quality-api.open-meteo.com/v1/air-quality')
    expect(aq.searchParams.get('hourly')?.split(',')).toEqual(
      expect.arrayContaining([
        'pm2_5',
        'pm10',
        'nitrogen_dioxide',
        'ozone',
        'sulphur_dioxide',
        'carbon_monoxide',
        'us_aqi',
      ]),
    )
    expect(aq.searchParams.get('forecast_days')).toBe('5')
    expect(aq.searchParams.get('past_days')).toBe('2')
    expect(aq.searchParams.get('timezone')).toBe('Asia/Karachi')
    expect(aq.searchParams.get('timeformat')).toBe('unixtime')

    const wx = new URL(buildWeatherUrl({ lat: 31.5204, lon: 74.3587 }))
    expect(wx.searchParams.get('hourly')?.split(',')).toEqual([
      'temperature_2m',
      'relative_humidity_2m',
      'wind_speed_10m',
      'wind_direction_10m',
      'boundary_layer_height',
      'visibility',
      'precipitation',
      'surface_pressure',
    ])
  })
})

/* a fake openaq behind the /openaq forwarding address */
function fakeOpenAq(routes: Record<string, unknown>, seen: string[] = []) {
  return (async (url: string | URL | Request) => {
    const path = String(url)
    seen.push(path)
    const key = Object.keys(routes).find((k) => path.startsWith(k))
    if (!key) return new Response('{}', { status: 404 })
    return new Response(JSON.stringify(routes[key]), { status: 200 })
  }) as typeof fetch
}

const now = Date.parse('2026-12-14T16:00:00Z')
const iso = (msAgo: number) => ({ utc: new Date(now - msAgo).toISOString(), local: '' })
const pm25Sensor = (id: number) => ({
  id,
  name: 'pm25 µg/m³',
  parameter: { id: 2, name: 'pm25', units: 'µg/m³' },
})

const location = (id: number, distance: number, extra: Record<string, unknown> = {}) => ({
  id,
  name: `Station ${id}`,
  locality: 'Lahore',
  isMobile: false,
  coordinates: { latitude: 31.5, longitude: 74.3 },
  distance,
  provider: { id: 1, name: 'Test provider' },
  sensors: [pm25Sensor(id * 10)],
  datetimeLast: iso(30 * 60 * 1000),
  ...extra,
})

describe('OpenAQ nearest station', () => {
  const options = { isOnline: () => true, sleep: async () => undefined }

  it('calls the same-site forwarding address with the coordinates as latitude,longitude', () => {
    expect(buildLocationsUrl({ lat: 31.5204, lon: 74.3587 })).toBe(
      '/openaq/v3/locations?coordinates=31.5204%2C74.3587&radius=25000&parameters_id=2&limit=20',
    )
    expect(buildLatestUrl(8118)).toBe('/openaq/v3/locations/8118/latest')
  })

  it('returns the nearest station with a fresh reading and skips broken items', async () => {
    const seen: string[] = []
    const fetchImpl = fakeOpenAq(
      {
        '/openaq/v3/locations?': {
          results: [
            location(3, 9000),
            { id: 99, name: 'Broken, no coordinates' },
            location(1, 2500),
            location(2, 4000, { isMobile: true }),
          ],
        },
        '/openaq/v3/locations/1/latest': {
          results: [{ datetime: iso(40 * 60 * 1000), value: 141.5, sensorsId: 10, locationsId: 1 }],
        },
      },
      seen,
    )
    const reading = await requestNearestPm25({ lat: 31.52, lon: 74.36 }, undefined, now, {
      ...options,
      fetchImpl,
    })
    expect(reading).toMatchObject({
      locationId: 1,
      pm25: 141.5,
      distanceKm: 2.5,
      provider: 'Test provider',
    })
    /* the mobile station and the broken item were never asked */
    expect(seen.some((u) => u.includes('/locations/2/'))).toBe(false)
  })

  it('moves on to the next station when the nearest one has an old reading', async () => {
    const fetchImpl = fakeOpenAq({
      '/openaq/v3/locations?': { results: [location(1, 1000), location(2, 3000)] },
      '/openaq/v3/locations/1/latest': {
        results: [{ datetime: iso(8 * 60 * 60 * 1000), value: 90, sensorsId: 10, locationsId: 1 }],
      },
      '/openaq/v3/locations/2/latest': {
        results: [{ datetime: iso(10 * 60 * 1000), value: 77, sensorsId: 20, locationsId: 2 }],
      },
    })
    const reading = await requestNearestPm25({ lat: 31.52, lon: 74.36 }, undefined, now, {
      ...options,
      fetchImpl,
    })
    expect(reading?.locationId).toBe(2)
    expect(reading?.pm25).toBe(77)
  })

  it('never sends an API key from the browser, the server side adds it', async () => {
    const keys: (string | null)[] = []
    const fetchImpl = (async (_url: string | URL | Request, init?: RequestInit) => {
      keys.push(new Headers(init?.headers).get('X-API-Key'))
      return new Response(JSON.stringify({ results: [] }), { status: 200 })
    }) as typeof fetch
    await requestNearestPm25({ lat: 31.5, lon: 74.3 }, undefined, now, { ...options, fetchImpl })
    expect(keys).toEqual([null])
  })

  it('reports a missing key on the server as unauthorized', async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ error: 'missing_key' }), { status: 401 })) as typeof fetch
    await expect(
      requestNearestPm25({ lat: 31.5, lon: 74.3 }, undefined, now, { ...options, fetchImpl }),
    ).rejects.toMatchObject({ kind: 'unauthorized' })
  })

  it('returns null when there is no station nearby', async () => {
    const fetchImpl = fakeOpenAq({ '/openaq/v3/locations?': { results: [] } })
    await expect(
      requestNearestPm25({ lat: 35.3, lon: 75.6 }, undefined, now, {
        ...options,
        fetchImpl,
      }),
    ).resolves.toBeNull()
  })

  it('reports an error when the forwarding address is missing (an html page comes back)', async () => {
    const fetchImpl = (async () =>
      new Response('<!doctype html><html></html>', { status: 200 })) as typeof fetch
    await expect(
      requestNearestPm25({ lat: 31.5, lon: 74.3 }, undefined, now, {
        ...options,
        fetchImpl,
      }),
    ).rejects.toMatchObject({ kind: 'invalid_response' })
  })
})
