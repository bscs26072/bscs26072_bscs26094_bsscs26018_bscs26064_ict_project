import { describe, expect, it } from 'vitest'
import { aqiCategories } from './aqi'
import { getHealthAdvice, healthDisclaimer, healthProfiles } from './health'

const maskText = (
  category: Parameters<typeof getHealthAdvice>[0],
  profile: Parameters<typeof getHealthAdvice>[1],
) => getHealthAdvice(category, profile).cards.find((c) => c.topic === 'mask')?.text ?? ''

describe('getHealthAdvice', () => {
  it('covers masks, windows, exercise, purifiers and commuting for every profile and category', () => {
    for (const profile of healthProfiles) {
      for (const category of aqiCategories) {
        const advice = getHealthAdvice(category.id, profile.id)
        expect(advice.cards.map((c) => c.topic)).toEqual([
          'mask',
          'windows',
          'exercise',
          'purifier',
          'commute',
        ])
        expect(advice.cards.every((c) => c.text.length > 10)).toBe(true)
        expect(advice.disclaimer).toBe(healthDisclaimer)
      }
    }
  })

  it('always tells people to consult a doctor for personal advice', () => {
    expect(healthDisclaimer).toMatch(/Consult a doctor for personal advice/)
  })

  it('advises an N95 or KN95 mask for everyone above AQI 150', () => {
    for (const category of ['unhealthy', 'veryUnhealthy', 'hazardous'] as const) {
      expect(maskText(category, 'general')).toMatch(/N95 or KN95/)
    }
    expect(maskText('usg', 'general')).not.toMatch(/N95/)
  })

  it('lets sensitive groups act one level earlier', () => {
    expect(maskText('usg', 'heartLung')).toMatch(/Consider .*N95/)
    const general = getHealthAdvice('moderate', 'general').cards.find(
      (c) => c.topic === 'exercise',
    )?.text
    const sensitive = getHealthAdvice('moderate', 'sensitive').cards.find(
      (c) => c.topic === 'exercise',
    )?.text
    expect(sensitive).not.toBe(general)
  })

  it('notes that masks do not suit very young children', () => {
    expect(maskText('unhealthy', 'sensitive')).toMatch(/young children/)
  })

  it('gives no special warnings for good air', () => {
    expect(maskText('good', 'general')).toBe('No mask needed.')
    expect(getHealthAdvice('good', 'general').profileNote).toBeNull()
  })
})
