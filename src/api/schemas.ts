import { z } from 'zod'

/*
  runtime checks for every api response.
  open-meteo often sends null for some hours, so every value is allowed to be null,
  and every variable array is optional. missing arrays are treated as all null later.
  we ask for timeformat unixtime, so time values are seconds since 1970 in utc.
*/

const nullableNumber = z.number().nullable()
const nullableNumberArray = z.array(nullableNumber)

export const airQualityHourlyKeys = [
  'pm2_5',
  'pm10',
  'nitrogen_dioxide',
  'ozone',
  'sulphur_dioxide',
  'carbon_monoxide',
  'us_aqi',
  'us_aqi_pm2_5',
  'us_aqi_pm10',
  'us_aqi_nitrogen_dioxide',
  'us_aqi_ozone',
  'us_aqi_sulphur_dioxide',
  'us_aqi_carbon_monoxide',
] as const

export type AirQualityKey = (typeof airQualityHourlyKeys)[number]

const airQualityValues = z.object({
  pm2_5: nullableNumber.optional(),
  pm10: nullableNumber.optional(),
  nitrogen_dioxide: nullableNumber.optional(),
  ozone: nullableNumber.optional(),
  sulphur_dioxide: nullableNumber.optional(),
  carbon_monoxide: nullableNumber.optional(),
  us_aqi: nullableNumber.optional(),
  us_aqi_pm2_5: nullableNumber.optional(),
  us_aqi_pm10: nullableNumber.optional(),
  us_aqi_nitrogen_dioxide: nullableNumber.optional(),
  us_aqi_ozone: nullableNumber.optional(),
  us_aqi_sulphur_dioxide: nullableNumber.optional(),
  us_aqi_carbon_monoxide: nullableNumber.optional(),
})

export const airQualityResponseSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  utc_offset_seconds: z.number().optional(),
  timezone: z.string().optional(),
  current: airQualityValues
    .extend({
      time: z.number(),
      interval: z.number().optional(),
    })
    .optional(),
  hourly: z.object({
    time: z.array(z.number()),
    pm2_5: nullableNumberArray.optional(),
    pm10: nullableNumberArray.optional(),
    nitrogen_dioxide: nullableNumberArray.optional(),
    ozone: nullableNumberArray.optional(),
    sulphur_dioxide: nullableNumberArray.optional(),
    carbon_monoxide: nullableNumberArray.optional(),
    us_aqi: nullableNumberArray.optional(),
    us_aqi_pm2_5: nullableNumberArray.optional(),
    us_aqi_pm10: nullableNumberArray.optional(),
    us_aqi_nitrogen_dioxide: nullableNumberArray.optional(),
    us_aqi_ozone: nullableNumberArray.optional(),
    us_aqi_sulphur_dioxide: nullableNumberArray.optional(),
    us_aqi_carbon_monoxide: nullableNumberArray.optional(),
  }),
  hourly_units: z.record(z.string(), z.string()).optional(),
})

export type AirQualityResponse = z.infer<typeof airQualityResponseSchema>

export const weatherHourlyKeys = [
  'temperature_2m',
  'relative_humidity_2m',
  'wind_speed_10m',
  'wind_direction_10m',
  'boundary_layer_height',
  'visibility',
  'precipitation',
  'surface_pressure',
] as const

export type WeatherKey = (typeof weatherHourlyKeys)[number]

export const weatherResponseSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  utc_offset_seconds: z.number().optional(),
  timezone: z.string().optional(),
  current: z
    .object({
      time: z.number(),
      interval: z.number().optional(),
      temperature_2m: nullableNumber.optional(),
      relative_humidity_2m: nullableNumber.optional(),
      wind_speed_10m: nullableNumber.optional(),
      wind_direction_10m: nullableNumber.optional(),
      precipitation: nullableNumber.optional(),
    })
    .optional(),
  hourly: z.object({
    time: z.array(z.number()),
    temperature_2m: nullableNumberArray.optional(),
    relative_humidity_2m: nullableNumberArray.optional(),
    wind_speed_10m: nullableNumberArray.optional(),
    wind_direction_10m: nullableNumberArray.optional(),
    boundary_layer_height: nullableNumberArray.optional(),
    visibility: nullableNumberArray.optional(),
    precipitation: nullableNumberArray.optional(),
    surface_pressure: nullableNumberArray.optional(),
  }),
  hourly_units: z.record(z.string(), z.string()).optional(),
})

export type WeatherResponse = z.infer<typeof weatherResponseSchema>

/*
  openaq v3. the list itself must have the right shape, but each item is checked on its
  own, so one odd station (for example one without coordinates) is skipped instead of
  hiding every other station.
*/
export const openAqListSchema = z.object({
  results: z.array(z.unknown()),
})

/* one item of GET /v3/locations?coordinates=lat,lon&radius=... */
export const openAqLocationSchema = z.object({
  id: z.number(),
  name: z.string().nullable().optional(),
  locality: z.string().nullable().optional(),
  isMobile: z.boolean().nullable().optional(),
  coordinates: z.object({ latitude: z.number(), longitude: z.number() }),
  distance: z.number().nullable().optional(),
  provider: z.object({ id: z.number(), name: z.string() }).nullable().optional(),
  sensors: z.array(
    z.object({
      id: z.number(),
      name: z.string().nullable().optional(),
      parameter: z.object({
        id: z.number(),
        name: z.string(),
        units: z.string(),
        displayName: z.string().nullable().optional(),
      }),
    }),
  ),
  datetimeLast: z.object({ utc: z.string(), local: z.string().optional() }).nullable().optional(),
})

export type OpenAqLocation = z.infer<typeof openAqLocationSchema>

/* one item of GET /v3/locations/{id}/latest */
export const openAqLatestItemSchema = z.object({
  datetime: z.object({ utc: z.string(), local: z.string().optional() }),
  value: z.number().nullable(),
  sensorsId: z.number(),
  locationsId: z.number(),
})

export type OpenAqLatestItem = z.infer<typeof openAqLatestItemSchema>

/* keeps the items that pass the schema and quietly drops the rest */
export function parseItems<T>(items: readonly unknown[], schema: z.ZodType<T>): T[] {
  const kept: T[] = []
  for (const item of items) {
    const result = schema.safeParse(item)
    if (result.success) kept.push(result.data)
  }
  return kept
}
