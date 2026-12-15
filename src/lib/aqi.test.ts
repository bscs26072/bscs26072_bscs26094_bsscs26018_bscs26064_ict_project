import { describe, expect, it } from 'vitest'
import {
  aqiCategories,
  aqiScalePosition,
  categoryFor,
  contrastRatio,
  displayAqi,
  dominantPollutant,
  hazeDensity,
  pm10ToAqi,
  pm25ToAqi,
  truncateTo,
  whoMultiple,
} from './aqi'

/* known values from the epa 2024 breakpoint tables, the edges of every band */
describe('pm25ToAqi (EPA 2024 breakpoints)', () => {
  it.each([
    [0, 0],
    [9.0, 50],
    [9.1, 51],
    [12.0, 56],
    [35.4, 100],
    [35.5, 101],
    [55.4, 150],
    [55.5, 151],
    [125.4, 200],
    [125.5, 201],
    [225.4, 300],
    [225.5, 301],
    [325.4, 500],
  ])('%f µg/m³ gives AQI %i', (concentration, expected) => {
    expect(pm25ToAqi(concentration)).toBe(expected)
  })

  it('cuts (does not round) the concentration to one decimal first', () => {
    expect(truncateTo(35.45, 1)).toBe(35.4)
    expect(pm25ToAqi(35.45)).toBe(100)
    expect(pm25ToAqi(9.09)).toBe(50)
  })

  it('keeps growing above 500 so the display can show 500+', () => {
    const aqi = pm25ToAqi(400)
    expect(aqi).toBeGreaterThan(500)
    expect(displayAqi(aqi)).toBe('500+')
  })

  it('returns null for missing or impossible values', () => {
    expect(pm25ToAqi(null)).toBeNull()
    expect(pm25ToAqi(undefined)).toBeNull()
    expect(pm25ToAqi(Number.NaN)).toBeNull()
    expect(pm25ToAqi(-1)).toBeNull()
  })
})

describe('pm10ToAqi (EPA 2024 breakpoints)', () => {
  it.each([
    [0, 0],
    [54, 50],
    [55, 51],
    [154, 100],
    [155, 101],
    [254, 150],
    [255, 151],
    [354, 200],
    [355, 201],
    [424, 300],
    [425, 301],
    [604, 500],
  ])('%i µg/m³ gives AQI %i', (concentration, expected) => {
    expect(pm10ToAqi(concentration)).toBe(expected)
  })

  it('cuts to whole numbers first', () => {
    expect(pm10ToAqi(54.9)).toBe(50)
  })
})

describe('categories', () => {
  it.each([
    [0, 'good'],
    [50, 'good'],
    [51, 'moderate'],
    [100, 'moderate'],
    [101, 'usg'],
    [150, 'usg'],
    [151, 'unhealthy'],
    [200, 'unhealthy'],
    [201, 'veryUnhealthy'],
    [300, 'veryUnhealthy'],
    [301, 'hazardous'],
    [999, 'hazardous'],
  ])('AQI %i is %s', (aqi, id) => {
    expect(categoryFor(aqi).id).toBe(id)
  })

  it('every badge text colour passes WCAG AA (4.5:1) on its EPA colour', () => {
    for (const category of aqiCategories) {
      expect(contrastRatio(category.onColor, category.color)).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('display helpers', () => {
  it('shows -- for no value and caps at 500+', () => {
    expect(displayAqi(null)).toBe('--')
    expect(displayAqi(152.4)).toBe('152')
    expect(displayAqi(500)).toBe('500')
    expect(displayAqi(501)).toBe('500+')
  })

  it('finds the pollutant with the highest sub index', () => {
    expect(dominantPollutant({ pm25: 153, pm10: 54, o3: 36 })).toBe('pm25')
    expect(dominantPollutant({ pm25: 40, o3: 95 })).toBe('o3')
    expect(dominantPollutant({ pm25: null })).toBeNull()
  })

  it('compares PM2.5 with the WHO 24 hour guideline of 15', () => {
    expect(whoMultiple(120)).toBe(8)
    expect(whoMultiple(null)).toBeNull()
  })

  it('places values on the equal width scale bar', () => {
    expect(aqiScalePosition(0)).toBe(0)
    expect(aqiScalePosition(50)).toBeCloseTo(1 / 6)
    expect(aqiScalePosition(25)).toBeCloseTo(1 / 12)
    expect(aqiScalePosition(500)).toBe(1)
    expect(aqiScalePosition(800)).toBe(1)
  })

  it('draws no haze for clean air and full haze from 300', () => {
    expect(hazeDensity(null)).toBe(0)
    expect(hazeDensity(30)).toBe(0)
    expect(hazeDensity(170)).toBeCloseTo(0.5)
    expect(hazeDensity(450)).toBe(1)
  })
})
