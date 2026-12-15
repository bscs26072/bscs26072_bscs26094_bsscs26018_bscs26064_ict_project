import { ApiError, fetchJson, type FetchJsonOptions } from './http'
import {
  openAqLatestItemSchema,
  openAqListSchema,
  openAqLocationSchema,
  parseItems,
} from './schemas'
import { distanceKm } from '../lib/cities'
import type { Coords } from './openMeteo'

/*
  openaq api v3 gives real readings from ground monitoring stations.
  docs: https://docs.openaq.org

  the page never talks to api.openaq.org itself and never sees the api key:
  1. openaq does not allow cross origin requests from browsers (see their faq,
     https://docs.openaq.org/about/faq), so a direct call would always fail.
  2. the key must stay secret, so it only lives on the server side.
  the page calls /openaq/v3/... on its own address. the forwarding step in
  api/openaq.ts adds the key and passes the request on to openaq. it runs in
  npm run dev and npm run preview (vite.config.ts), on vercel and on netlify.
  when no key is set there, it answers 401 and the card says "No ground station nearby".
*/

export const openAqUpstream = 'https://api.openaq.org'
export const openAqProxyPrefix = '/openaq'
export const openAqBase = `${openAqProxyPrefix}/v3`
export const openAqPm25ParameterId = 2
/* openaq allows at most 25 km for a point and radius search */
export const searchRadiusM = 25_000
/* readings older than this are not shown as current */
export const maxReadingAgeMs = 6 * 60 * 60 * 1000
/* at most this many stations are asked for a reading, nearest first */
const maxStationsTried = 4

export interface GroundReading {
  locationId: number
  stationName: string
  locality: string | null
  provider: string | null
  distanceKm: number
  pm25: number
  measuredAt: number
}

export function buildLocationsUrl(coords: Coords): string {
  const params = new URLSearchParams({
    coordinates: `${coords.lat.toFixed(4)},${coords.lon.toFixed(4)}`,
    radius: String(searchRadiusM),
    parameters_id: String(openAqPm25ParameterId),
    limit: '20',
  })
  return `${openAqBase}/locations?${params.toString()}`
}

export function buildLatestUrl(locationId: number): string {
  return `${openAqBase}/locations/${locationId}/latest`
}

/*
  finds the nearest station that has a pm2.5 sensor with a reading from the last
  six hours. stations are tried from nearest to farthest, at most four of them,
  so a broken or silent station does not hide a working one a little further away.
  returns null when there is no such station, the card then says so.
*/
export async function requestNearestPm25(
  coords: Coords,
  signal?: AbortSignal,
  nowMs: number = Date.now(),
  fetchOptions: Pick<FetchJsonOptions, 'fetchImpl' | 'sleep' | 'isOnline'> = {},
): Promise<GroundReading | null> {
  /* no key here: the forwarding step on the server adds it */
  const options = { ...fetchOptions, signal, retries: 1 }
  const list = openAqListSchema.safeParse(await fetchJson(buildLocationsUrl(coords), options))
  if (!list.success) {
    throw new ApiError('invalid_response', 'The ground station list had an unexpected shape.')
  }

  const candidates = parseItems(list.data.results, openAqLocationSchema)
    .filter((loc) => !loc.isMobile)
    .map((loc) => {
      const sensor = loc.sensors.find((s) => s.parameter.id === openAqPm25ParameterId)
      const km =
        loc.distance != null
          ? loc.distance / 1000
          : distanceKm(coords.lat, coords.lon, loc.coordinates.latitude, loc.coordinates.longitude)
      const lastSeen = loc.datetimeLast ? Date.parse(loc.datetimeLast.utc) : Number.NaN
      return { loc, sensor, km, lastSeen }
    })
    .filter((c) => c.sensor && c.km <= searchRadiusM / 1000)
    /* stations that have been silent for longer than six hours cannot have a fresh reading */
    .filter((c) => Number.isNaN(c.lastSeen) || nowMs - c.lastSeen <= maxReadingAgeMs)
    .sort((a, b) => a.km - b.km)
    .slice(0, maxStationsTried)

  for (const candidate of candidates) {
    const latest = openAqListSchema.safeParse(
      await fetchJson(buildLatestUrl(candidate.loc.id), options),
    )
    if (!latest.success) continue
    const reading = parseItems(latest.data.results, openAqLatestItemSchema).find(
      (r) => r.sensorsId === candidate.sensor?.id,
    )
    if (!reading || reading.value == null || reading.value < 0) continue
    const measuredAt = Date.parse(reading.datetime.utc)
    if (Number.isNaN(measuredAt) || nowMs - measuredAt > maxReadingAgeMs) continue
    return {
      locationId: candidate.loc.id,
      stationName: candidate.loc.name?.trim() || `Station ${candidate.loc.id}`,
      locality: candidate.loc.locality?.trim() || null,
      provider: candidate.loc.provider?.name ?? null,
      distanceKm: candidate.km,
      pm25: reading.value,
      measuredAt,
    }
  }
  return null
}
