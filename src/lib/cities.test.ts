import { describe, expect, it } from 'vitest'
import {
  cities,
  distanceKm,
  isInPakistanBox,
  isSmogSeasonMonth,
  nearestCity,
  placeFromPosition,
  resolvePlace,
  searchCities,
  smogSeasonId,
} from './cities'

describe('city list', () => {
  it('has the 18 cities from the brief, all inside the Pakistan box', () => {
    expect(cities.map((c) => c.name)).toEqual([
      'Lahore',
      'Karachi',
      'Islamabad',
      'Rawalpindi',
      'Faisalabad',
      'Multan',
      'Peshawar',
      'Quetta',
      'Gujranwala',
      'Sialkot',
      'Hyderabad',
      'Bahawalpur',
      'Sargodha',
      'Sukkur',
      'Abbottabad',
      'Muzaffarabad',
      'Gilgit',
      'Skardu',
    ])
    for (const city of cities) expect(isInPakistanBox(city.lat, city.lon)).toBe(true)
  })

  it('measures distance with the haversine formula', () => {
    /* lahore to islamabad is about 270 km in a straight line */
    expect(distanceKm(31.5204, 74.3587, 33.6844, 73.0479)).toBeGreaterThan(260)
    expect(distanceKm(31.5204, 74.3587, 33.6844, 73.0479)).toBeLessThan(280)
  })
})

describe('placeFromPosition (city snapping)', () => {
  it('keeps a position inside Pakistan, rounded to about 1 km, named after the nearest city', () => {
    const result = placeFromPosition(31.55432, 74.34321)
    expect(result.snapped).toBe(false)
    expect(result.place).toEqual({ kind: 'gps', lat: 31.55, lon: 74.34, nearestCityId: 'lahore' })
    expect(resolvePlace(result.place)).toMatchObject({
      name: 'My location',
      subtitle: 'Near Lahore',
      isGps: true,
    })
  })

  it('snaps a position outside Pakistan to the nearest city', () => {
    const dubai = placeFromPosition(25.2048, 55.2708)
    expect(dubai.snapped).toBe(true)
    expect(dubai.place).toEqual({ kind: 'city', cityId: 'karachi' })

    const london = placeFromPosition(51.5072, -0.1276)
    expect(london.snapped).toBe(true)
    expect(london.place).toEqual({ kind: 'city', cityId: 'quetta' })
  })

  it('finds the nearest city for a point', () => {
    expect(nearestCity(33.6844, 73.0479).city.id).toBe('islamabad')
    expect(nearestCity(24.9, 67.1).city.id).toBe('karachi')
  })

  it('falls back to Lahore for an unknown saved city', () => {
    expect(resolvePlace({ kind: 'city', cityId: 'atlantis' }).city.id).toBe('lahore')
  })
})

describe('searchCities', () => {
  it('lists every city alphabetically for an empty search', () => {
    const all = searchCities('')
    expect(all).toHaveLength(18)
    expect(all[0].name).toBe('Abbottabad')
  })

  it('puts names that start with the search first', () => {
    expect(searchCities('la')[0].name).toBe('Lahore')
    expect(searchCities('SIAL').map((c) => c.name)).toEqual(['Sialkot'])
  })

  it('also matches the province', () => {
    expect(searchCities('gilgit-baltistan').map((c) => c.name)).toEqual(['Gilgit', 'Skardu'])
  })
})

describe('smog season', () => {
  it('runs from October to February', () => {
    expect([10, 11, 12, 1, 2].every(isSmogSeasonMonth)).toBe(true)
    expect([3, 4, 5, 6, 7, 8, 9].some(isSmogSeasonMonth)).toBe(false)
  })

  it('is named after the year it starts in', () => {
    expect(smogSeasonId(2026, 12)).toBe('2026')
    expect(smogSeasonId(2027, 1)).toBe('2026')
  })
})
