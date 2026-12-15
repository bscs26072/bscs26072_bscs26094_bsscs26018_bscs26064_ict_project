import { describe, expect, it } from 'vitest'
import { pkMidnight } from '../test/factories'
import {
  floorToHour,
  formatAgo,
  formatPkDayMonth,
  formatPkTime,
  formatPkWeekday,
  hourMs,
  pkDateKey,
  pkHour,
  relativeDayLabel,
} from './time'

/* the test setup sets the computer to new york time, so these prove pakistan time is used */
describe('Pakistan time', () => {
  it('shows clock times in PKT (UTC+5) whatever the device time zone is', () => {
    const utcNoon = Date.parse('2026-12-14T12:00:00Z')
    expect(formatPkTime(utcNoon)).toBe('17:00')
    expect(pkHour(utcNoon)).toBe(17)
  })

  it('starts a new Pakistan day at 19:00 UTC', () => {
    expect(pkDateKey(Date.parse('2026-12-14T18:59:00Z'))).toBe('2026-12-14')
    expect(pkDateKey(Date.parse('2026-12-14T19:00:00Z'))).toBe('2026-12-15')
  })

  it('names days and dates in PKT', () => {
    const midnight = pkMidnight('2026-12-15')
    expect(formatPkWeekday(midnight)).toBe('Tue')
    expect(formatPkWeekday(midnight, 'long')).toBe('Tuesday')
    expect(formatPkDayMonth(midnight)).toBe('15 Dec')
  })

  it('labels today and tomorrow', () => {
    const now = pkMidnight('2026-12-15') + 22 * hourMs
    expect(relativeDayLabel('2026-12-15', now, now)).toBe('Today')
    expect(relativeDayLabel('2026-12-16', now, now + 3 * hourMs)).toBe('Tomorrow')
    expect(relativeDayLabel('2026-12-17', now, pkMidnight('2026-12-17'))).toBe('Thu')
  })

  it('says how long ago something happened', () => {
    const now = Date.parse('2026-12-14T12:00:00Z')
    expect(formatAgo(now - 20_000, now)).toBe('just now')
    expect(formatAgo(now - 12 * 60_000, now)).toBe('12 min ago')
    expect(formatAgo(now - 3 * hourMs, now)).toBe('3 h ago')
    expect(formatAgo(now - 30 * hourMs, now)).toBe('1 day ago')
  })

  it('rounds down to the hour', () => {
    expect(floorToHour(Date.parse('2026-12-14T12:34:56Z'))).toBe(Date.parse('2026-12-14T12:00:00Z'))
  })
})
