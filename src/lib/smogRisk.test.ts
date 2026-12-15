import { describe, expect, it } from 'vitest'
import { calmWeather, makeHours, pkMidnight } from '../test/factories'
import type { WeatherValues } from './series'
import { computeSmogRisk, levelFromScore, smogWeights } from './smogRisk'

const day = pkMidnight('2026-12-15')

/* a pakistan calendar day of 24 hours with the same pm2.5 and weather made per hour */
function buildDay(pm25: number | null, weather: (hour: number) => WeatherValues | null) {
  return makeHours(day, 24, (hour) => ({
    aqi: 100,
    aqiSource: 'model',
    pollutants: { pm25, pm10: null, no2: null, o3: null, so2: null, co: null },
    weather: weather(hour),
  }))
}

const stagnant = (): WeatherValues => ({
  ...calmWeather,
  rh: 88,
  wind: 2,
  blh: 120,
  vis: 900,
  precip: 0,
})

const clearAndWindy = (): WeatherValues => ({
  ...calmWeather,
  rh: 35,
  wind: 22,
  blh: 1500,
  vis: 20000,
  precip: 0.4,
})

describe('computeSmogRisk', () => {
  it('weights add up to 1', () => {
    const total = Object.values(smogWeights).reduce((sum, w) => sum + w, 0)
    expect(total).toBeCloseTo(1)
  })

  it('rates heavy pollution in calm, damp, foggy air as high', () => {
    const risk = computeSmogRisk(buildDay(130, stagnant))
    expect(risk.level).toBe('high')
    expect(risk.score).toBeGreaterThan(0.9)
    expect(risk.limitedData).toBe(false)
    const driving = risk.factors.filter((f) => f.driving).map((f) => f.id)
    expect(driving).toEqual(
      expect.arrayContaining(['pm25', 'boundaryLayer', 'wind', 'humidity', 'visibility', 'rain']),
    )
  })

  it('rates clean air with wind and rain as low', () => {
    const risk = computeSmogRisk(buildDay(8, () => ({ ...clearAndWindy(), precip: 0.3 })))
    /* 24 hours of 0.3 mm is 7.2 mm of rain, enough to wash the air */
    expect(risk.level).toBe('low')
    expect(risk.factors.find((f) => f.id === 'rain')?.score).toBe(0)
  })

  it('never rates clean air as high, even when the weather is stagnant (safety rule a)', () => {
    const risk = computeSmogRisk(buildDay(10, stagnant))
    /* weather alone gives 0.65, which would be high */
    expect(risk.score).toBeGreaterThanOrEqual(0.6)
    expect(risk.level).toBe('elevated')
  })

  it('counts a low mixing layer only at night and in the early morning', () => {
    const daytimeOnlyLow = computeSmogRisk(
      buildDay(40, (hour) => ({ ...calmWeather, blh: hour >= 12 && hour < 16 ? 100 : 900 })),
    )
    expect(daytimeOnlyLow.factors.find((f) => f.id === 'boundaryLayer')?.score).toBe(0)

    const nightLow = computeSmogRisk(
      buildDay(40, (hour) => ({ ...calmWeather, blh: hour < 10 ? 100 : 900 })),
    )
    /* 10 of the 16 night and morning hours (00 to 09, 18 to 23) are below 300 m */
    expect(nightLow.factors.find((f) => f.id === 'boundaryLayer')?.score).toBeCloseTo(10 / 16)
  })

  it('leaves out factors without data and scales up the others', () => {
    const risk = computeSmogRisk(buildDay(130, () => ({ ...stagnant(), blh: null, vis: null })))
    const blh = risk.factors.find((f) => f.id === 'boundaryLayer')
    expect(blh?.available).toBe(false)
    expect(blh?.detail).toMatch(/not available/)
    /* every factor that has data scores 1, so the weighted average is still 1 */
    expect(risk.score).toBeCloseTo(1)
    expect(risk.limitedData).toBe(false)
  })

  it('flags limited data when only pm2.5 is known', () => {
    const risk = computeSmogRisk(buildDay(60, () => null))
    expect(risk.limitedData).toBe(true)
    expect(risk.hoursWithWeather).toBe(0)
    expect(risk.factors.filter((f) => f.available).map((f) => f.id)).toEqual(['pm25'])
    /* pm2.5 of 60 scores (60 - 15) / (75 - 15) = 0.75 */
    expect(risk.score).toBeCloseTo(0.75)
  })

  it('lists the factors that drive the risk first', () => {
    const risk = computeSmogRisk(buildDay(100, () => ({ ...clearAndWindy(), rh: 90 })))
    expect(risk.factors[0].driving).toBe(true)
    const firstQuiet = risk.factors.findIndex((f) => !f.driving)
    expect(risk.factors.slice(firstQuiet).every((f) => !f.driving)).toBe(true)
  })

  it('maps scores to levels at 0.35 and 0.6', () => {
    expect(levelFromScore(0.34)).toBe('low')
    expect(levelFromScore(0.35)).toBe('elevated')
    expect(levelFromScore(0.59)).toBe('elevated')
    expect(levelFromScore(0.6)).toBe('high')
  })
})
