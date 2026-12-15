import { describe, expect, it } from 'vitest'
import { makeHours, pkMidnight } from '../test/factories'
import { alertKey, decideAlert, type AlertConfig } from './alertsCore'
import { hourMs } from './time'

const today = pkMidnight('2026-12-14')
const now = today + 9 * hourMs
/* today stays at 120, tomorrow peaks at 182 */
const points = makeHours(today, 48, (i) => ({ aqi: i < 24 ? 120 : i === 30 ? 182 : 140 }))
const place = { name: 'Lahore', lat: 31.5204, lon: 74.3587 }

describe('decideAlert', () => {
  it('notifies when tomorrow goes above the threshold', () => {
    const decision = decideAlert(points, now, { enabled: true, threshold: 150, place })
    expect(decision).toMatchObject({ notify: true, maxAqi: 182, title: 'Air alert for Lahore' })
    expect(decision?.body).toMatch(/AQI 182, above your limit of 150/)
  })

  it('does not notify below the threshold', () => {
    expect(decideAlert(points, now, { enabled: true, threshold: 200, place })?.notify).toBe(false)
  })

  it('sends each alert only once per place, day and threshold', () => {
    const key = alertKey(place, '2026-12-15', 150)
    const config: AlertConfig = { enabled: true, threshold: 150, place, lastSentKey: key }
    expect(decideAlert(points, now, config)?.notify).toBe(false)
  })

  it('does nothing when alerts are off or no place is set', () => {
    expect(decideAlert(points, now, { enabled: false, threshold: 150, place })).toBeNull()
    expect(decideAlert(points, now, { enabled: true, threshold: 150, place: null })).toBeNull()
  })
})
