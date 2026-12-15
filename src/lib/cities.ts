import { en, type Strings } from '../i18n/en'

/*
  the preloaded cities. coordinates are the city centres in decimal degrees.
  smogSeason marks cities in punjab, islamabad and northern sindh, where winter smog
  usually builds between october and february.
*/

export interface City {
  id: string
  name: string
  province: string
  lat: number
  lon: number
  smogSeason: boolean
}

export const cities: readonly City[] = [
  {
    id: 'lahore',
    name: 'Lahore',
    province: 'Punjab',
    lat: 31.5204,
    lon: 74.3587,
    smogSeason: true,
  },
  {
    id: 'karachi',
    name: 'Karachi',
    province: 'Sindh',
    lat: 24.8607,
    lon: 67.0011,
    smogSeason: false,
  },
  {
    id: 'islamabad',
    name: 'Islamabad',
    province: 'Islamabad Capital Territory',
    lat: 33.6844,
    lon: 73.0479,
    smogSeason: true,
  },
  {
    id: 'rawalpindi',
    name: 'Rawalpindi',
    province: 'Punjab',
    lat: 33.5651,
    lon: 73.0169,
    smogSeason: true,
  },
  {
    id: 'faisalabad',
    name: 'Faisalabad',
    province: 'Punjab',
    lat: 31.418,
    lon: 73.079,
    smogSeason: true,
  },
  {
    id: 'multan',
    name: 'Multan',
    province: 'Punjab',
    lat: 30.1575,
    lon: 71.5249,
    smogSeason: true,
  },
  {
    id: 'peshawar',
    name: 'Peshawar',
    province: 'Khyber Pakhtunkhwa',
    lat: 34.0151,
    lon: 71.5249,
    smogSeason: false,
  },
  {
    id: 'quetta',
    name: 'Quetta',
    province: 'Balochistan',
    lat: 30.1798,
    lon: 66.975,
    smogSeason: false,
  },
  {
    id: 'gujranwala',
    name: 'Gujranwala',
    province: 'Punjab',
    lat: 32.1877,
    lon: 74.1945,
    smogSeason: true,
  },
  {
    id: 'sialkot',
    name: 'Sialkot',
    province: 'Punjab',
    lat: 32.4945,
    lon: 74.5229,
    smogSeason: true,
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    province: 'Sindh',
    lat: 25.396,
    lon: 68.3578,
    smogSeason: false,
  },
  {
    id: 'bahawalpur',
    name: 'Bahawalpur',
    province: 'Punjab',
    lat: 29.3956,
    lon: 71.6836,
    smogSeason: true,
  },
  {
    id: 'sargodha',
    name: 'Sargodha',
    province: 'Punjab',
    lat: 32.0836,
    lon: 72.6711,
    smogSeason: true,
  },
  { id: 'sukkur', name: 'Sukkur', province: 'Sindh', lat: 27.7052, lon: 68.8574, smogSeason: true },
  {
    id: 'abbottabad',
    name: 'Abbottabad',
    province: 'Khyber Pakhtunkhwa',
    lat: 34.1688,
    lon: 73.2215,
    smogSeason: false,
  },
  {
    id: 'muzaffarabad',
    name: 'Muzaffarabad',
    province: 'Azad Jammu and Kashmir',
    lat: 34.37,
    lon: 73.4711,
    smogSeason: false,
  },
  {
    id: 'gilgit',
    name: 'Gilgit',
    province: 'Gilgit-Baltistan',
    lat: 35.9208,
    lon: 74.3089,
    smogSeason: false,
  },
  {
    id: 'skardu',
    name: 'Skardu',
    province: 'Gilgit-Baltistan',
    lat: 35.2971,
    lon: 75.6333,
    smogSeason: false,
  },
]

export const defaultCityId = 'lahore'

/* a simple box around pakistan, a little wider than the border so edge towns are kept */
export const pakistanBounds = { minLat: 23.5, maxLat: 37.2, minLon: 60.8, maxLon: 77.9 }

export function getCity(id: string): City | undefined {
  return cities.find((c) => c.id === id)
}

export function isInPakistanBox(lat: number, lon: number): boolean {
  return (
    lat >= pakistanBounds.minLat &&
    lat <= pakistanBounds.maxLat &&
    lon >= pakistanBounds.minLon &&
    lon <= pakistanBounds.maxLon
  )
}

/* great circle distance in kilometres (haversine formula) */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function nearestCity(lat: number, lon: number): { city: City; km: number } {
  let best = cities[0]
  let bestKm = Infinity
  for (const city of cities) {
    const km = distanceKm(lat, lon, city.lat, city.lon)
    if (km < bestKm) {
      best = city
      bestKm = km
    }
  }
  return { city: best, km: bestKm }
}

export type Place =
  | { kind: 'city'; cityId: string }
  | { kind: 'gps'; lat: number; lon: number; nearestCityId: string }

/*
  what to do with a position from the browser.
  inside pakistan we use the exact spot and name it after the closest city.
  outside pakistan the forecast would not be useful, so we snap to the closest city.
*/
export function placeFromPosition(
  lat: number,
  lon: number,
): { place: Place; snapped: boolean; nearest: City; km: number } {
  const { city, km } = nearestCity(lat, lon)
  if (isInPakistanBox(lat, lon)) {
    const roundedLat = Math.round(lat * 100) / 100
    const roundedLon = Math.round(lon * 100) / 100
    return {
      place: { kind: 'gps', lat: roundedLat, lon: roundedLon, nearestCityId: city.id },
      snapped: false,
      nearest: city,
      km,
    }
  }
  return { place: { kind: 'city', cityId: city.id }, snapped: true, nearest: city, km }
}

export interface ResolvedPlace {
  key: string
  name: string
  subtitle: string
  lat: number
  lon: number
  city: City
  isGps: boolean
}

/* a city name and its province in the chosen language */
export function cityName(city: City, t: Strings = en): string {
  return t.places.cities[city.id] ?? city.name
}

export function provinceName(city: City, t: Strings = en): string {
  return t.places.provinces[city.province] ?? city.province
}

export function resolvePlace(place: Place, t: Strings = en): ResolvedPlace {
  if (place.kind === 'gps') {
    const city = getCity(place.nearestCityId) ?? nearestCity(place.lat, place.lon).city
    return {
      key: `gps:${place.lat.toFixed(2)},${place.lon.toFixed(2)}`,
      name: t.places.myLocation,
      subtitle: t.places.near(cityName(city, t)),
      lat: place.lat,
      lon: place.lon,
      city,
      isGps: true,
    }
  }
  const city = getCity(place.cityId) ?? (getCity(defaultCityId) as City)
  return {
    key: `city:${city.id}`,
    name: cityName(city, t),
    subtitle: provinceName(city, t),
    lat: city.lat,
    lon: city.lon,
    city,
    isGps: false,
  }
}

/*
  search by city or province, in english and in the chosen language, so typing
  lahore or لاہور both work. names that start with the query come first.
*/
export function searchCities(query: string, t: Strings = en): City[] {
  const q = query.trim().toLocaleLowerCase()
  const byName = (a: City, b: City) => cityName(a, t).localeCompare(cityName(b, t), t.meta.locale)
  if (!q) return [...cities].sort(byName)
  const starts: City[] = []
  const contains: City[] = []
  for (const city of cities) {
    const names = [city.name, cityName(city, t)].map((n) => n.toLocaleLowerCase())
    const provinces = [city.province, provinceName(city, t)].map((n) => n.toLocaleLowerCase())
    if (names.some((n) => n.startsWith(q))) starts.push(city)
    else if (names.some((n) => n.includes(q)) || provinces.some((n) => n.includes(q))) {
      contains.push(city)
    }
  }
  return [...starts.sort(byName), ...contains.sort(byName)]
}

/* winter smog season in the plains is roughly october to february */
export function isSmogSeasonMonth(month: number): boolean {
  return month >= 10 || month <= 2
}

/* a season runs from october to february, so it is named after the year it starts in */
export function smogSeasonId(year: number, month: number): string {
  return String(month >= 10 ? year : year - 1)
}
