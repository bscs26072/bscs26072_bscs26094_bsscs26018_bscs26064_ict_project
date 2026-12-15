/*
  saves real api answers as test fixtures in src/test/fixtures/real.
  run it with: npm run fixtures:capture
  if OPENAQ_API_KEY is set in .env (or in the terminal), it also saves openaq answers:
  the station list for lahore and the latest readings of the 4 nearest fixed stations
  with a pm2.5 sensor, the same ones the app would ask for.

  the query parameters below must match src/api/openMeteo.ts and src/api/openaq.ts.
  the test in src/test/realFixtures.test.ts checks that they still match, so if the
  app changes its requests, that test fails until the fixtures are captured again.
*/
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'src', 'test', 'fixtures', 'real')

const places = [
  { id: 'lahore', lat: 31.5204, lon: 74.3587 },
  { id: 'karachi', lat: 24.8607, lon: 67.0011 },
]

const airQualityKeys = [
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
]

const weatherHourlyKeys = [
  'temperature_2m',
  'relative_humidity_2m',
  'wind_speed_10m',
  'wind_direction_10m',
  'boundary_layer_height',
  'visibility',
  'precipitation',
  'surface_pressure',
]

const weatherCurrentKeys = [
  'temperature_2m',
  'relative_humidity_2m',
  'wind_speed_10m',
  'wind_direction_10m',
  'precipitation',
]

function airQualityUrl(place) {
  const params = new URLSearchParams({
    latitude: place.lat.toFixed(4),
    longitude: place.lon.toFixed(4),
    hourly: airQualityKeys.join(','),
    current: airQualityKeys.join(','),
    forecast_days: '5',
    past_days: '2',
    timezone: 'Asia/Karachi',
    timeformat: 'unixtime',
  })
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`
}

function weatherUrl(place) {
  const params = new URLSearchParams({
    latitude: place.lat.toFixed(4),
    longitude: place.lon.toFixed(4),
    hourly: weatherHourlyKeys.join(','),
    current: weatherCurrentKeys.join(','),
    forecast_days: '5',
    past_days: '2',
    timezone: 'Asia/Karachi',
    timeformat: 'unixtime',
    wind_speed_unit: 'kmh',
    temperature_unit: 'celsius',
    precipitation_unit: 'mm',
  })
  return `https://api.open-meteo.com/v1/forecast?${params}`
}

function openAqLocationsUrl(place) {
  const params = new URLSearchParams({
    coordinates: `${place.lat.toFixed(4)},${place.lon.toFixed(4)}`,
    radius: '25000',
    parameters_id: '2',
    limit: '20',
  })
  return `https://api.openaq.org/v3/locations?${params}`
}

async function getJson(url, headers = {}) {
  const response = await fetch(url, { headers: { Accept: 'application/json', ...headers } })
  if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`)
  return response.json()
}

async function save(name, data) {
  await writeFile(join(outDir, name), `${JSON.stringify(data, null, 2)}\n`)
  console.log(`saved ${name}`)
}

async function main() {
  await mkdir(outDir, { recursive: true })
  const manifest = { capturedAt: new Date().toISOString(), files: [] }

  for (const place of places) {
    const aqUrl = airQualityUrl(place)
    const aqName = `open-meteo-air-quality-${place.id}.json`
    await save(aqName, await getJson(aqUrl))
    manifest.files.push({ kind: 'air-quality', place, file: aqName, url: aqUrl })

    const wxUrl = weatherUrl(place)
    const wxName = `open-meteo-weather-${place.id}.json`
    await save(wxName, await getJson(wxUrl))
    manifest.files.push({ kind: 'weather', place, file: wxName, url: wxUrl })
  }

  const key = (process.env.OPENAQ_API_KEY ?? process.env.OPENAQ_KEY ?? '').trim()
  if (key) {
    const place = places[0]
    const locUrl = openAqLocationsUrl(place)
    const locations = await getJson(locUrl, { 'X-API-Key': key })
    const locName = `openaq-locations-${place.id}.json`
    await save(locName, locations)
    manifest.files.push({ kind: 'openaq-locations', place, file: locName, url: locUrl })
    /* the same choice the app makes: fixed stations with a pm2.5 sensor, nearest first */
    const candidates = (locations.results ?? [])
      .filter((loc) => !loc.isMobile && loc.sensors?.some((s) => s.parameter?.id === 2))
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
      .slice(0, 4)
    for (const loc of candidates) {
      const latestUrl = `https://api.openaq.org/v3/locations/${loc.id}/latest`
      const latestName = `openaq-latest-${loc.id}.json`
      await save(latestName, await getJson(latestUrl, { 'X-API-Key': key }))
      manifest.files.push({ kind: 'openaq-latest', place, file: latestName, url: latestUrl })
    }
  } else {
    console.log('OPENAQ_API_KEY is not set, skipping the openaq fixtures')
  }

  await save('manifest.json', manifest)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
