import { ApiError, fetchJson } from './http'
import {
  airQualityHourlyKeys,
  airQualityResponseSchema,
  weatherHourlyKeys,
  weatherResponseSchema,
  type AirQualityResponse,
  type WeatherResponse,
} from './schemas'
import { pkTimeZone } from '../lib/time'

/*
  open-meteo air quality api (cams model data) and forecast api (weather drivers).
  both are free, need no key and allow calls straight from the browser.
  docs: https://open-meteo.com/en/docs/air-quality-api and https://open-meteo.com/en/docs
*/

export const airQualityEndpoint = 'https://air-quality-api.open-meteo.com/v1/air-quality'
export const forecastEndpoint = 'https://api.open-meteo.com/v1/forecast'

export interface Coords {
  lat: number
  lon: number
}

export const forecastDays = 5
export const pastDays = 2

export function buildAirQualityUrl(
  coords: Coords,
  options: { forecastDays?: number; pastDays?: number } = {},
): string {
  const params = new URLSearchParams({
    latitude: coords.lat.toFixed(4),
    longitude: coords.lon.toFixed(4),
    hourly: airQualityHourlyKeys.join(','),
    current: airQualityHourlyKeys.join(','),
    forecast_days: String(options.forecastDays ?? forecastDays),
    past_days: String(options.pastDays ?? pastDays),
    timezone: pkTimeZone,
    timeformat: 'unixtime',
  })
  return `${airQualityEndpoint}?${params.toString()}`
}

const weatherCurrentKeys = [
  'temperature_2m',
  'relative_humidity_2m',
  'wind_speed_10m',
  'wind_direction_10m',
  'precipitation',
] as const

export function buildWeatherUrl(coords: Coords): string {
  const params = new URLSearchParams({
    latitude: coords.lat.toFixed(4),
    longitude: coords.lon.toFixed(4),
    hourly: weatherHourlyKeys.join(','),
    current: weatherCurrentKeys.join(','),
    forecast_days: String(forecastDays),
    past_days: String(pastDays),
    timezone: pkTimeZone,
    timeformat: 'unixtime',
    wind_speed_unit: 'kmh',
    temperature_unit: 'celsius',
    precipitation_unit: 'mm',
  })
  return `${forecastEndpoint}?${params.toString()}`
}

export function parseAirQuality(json: unknown): AirQualityResponse {
  const result = airQualityResponseSchema.safeParse(json)
  if (!result.success) {
    throw new ApiError('invalid_response', 'The air quality data did not have the expected shape.')
  }
  const data = result.data
  /* a point outside the model grid comes back with every value empty */
  const hasAnyValue =
    (data.hourly.us_aqi ?? []).some((v) => v != null) ||
    (data.hourly.pm2_5 ?? []).some((v) => v != null)
  if (data.hourly.time.length === 0 || !hasAnyValue) {
    throw new ApiError('no_coverage', 'No air quality data for this location.')
  }
  return data
}

export function parseWeather(json: unknown): WeatherResponse {
  const result = weatherResponseSchema.safeParse(json)
  if (!result.success) {
    throw new ApiError('invalid_response', 'The weather data did not have the expected shape.')
  }
  return result.data
}

export async function requestAirQuality(
  coords: Coords,
  signal?: AbortSignal,
  options: { forecastDays?: number; pastDays?: number; retries?: number } = {},
): Promise<AirQualityResponse> {
  const json = await fetchJson(buildAirQualityUrl(coords, options), {
    signal,
    retries: options.retries,
  })
  return parseAirQuality(json)
}

export async function requestWeather(
  coords: Coords,
  signal?: AbortSignal,
): Promise<WeatherResponse> {
  const json = await fetchJson(buildWeatherUrl(coords), { signal })
  return parseWeather(json)
}
