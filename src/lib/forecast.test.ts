import { describe, expect, it } from 'vitest'
import { makeHours, pkMidnight } from '../test/factories'
import {
  bestTimeSentence,
  bestTimeWindow,
  dailySummaries,
  next24Hours,
  niceAxisMax,
  past48Hours,
  peakNext24,
  tomorrowMaxAqi,
} from './forecast'
import { formatPkTime, hourMs } from './time'

const day1 = pkMidnight('2026-12-14')

/* aqi that is high at night and lowest in the afternoon, like a winter day in lahore */
function winterAqi(hourOfDay: number): number {
  return hourOfDay >= 13 && hourOfDay <= 16 ? 90 : hourOfDay < 6 ? 60 : 180
}

const points = makeHours(day1, 7 * 24, (i) => ({
  aqi: winterAqi(i % 24),
  aqiSource: 'model',
  dominant: 'pm25',
}))

describe('time windows', () => {
  const now = day1 + 2 * 24 * hourMs + 10.5 * hourMs

  it('takes the next 24 hours from the current hour, and the 48 before it', () => {
    const next = next24Hours(points, now)
    expect(next).toHaveLength(24)
    expect(next[0].t).toBe(day1 + (2 * 24 + 10) * hourMs)
    const past = past48Hours(points, now)
    expect(past).toHaveLength(48)
    expect(past[past.length - 1].t).toBe(next[0].t - hourMs)
  })

  it('finds the peak of the next 24 hours', () => {
    expect(peakNext24(points, now)?.aqi).toBe(180)
  })
})

describe('bestTimeWindow', () => {
  it('picks the cleanest two hours, preferring daytime', () => {
    const now = day1 + 9 * hourMs
    const best = bestTimeWindow(points, now)
    /* the night hours (60) are cleaner, but the afternoon (90) is the best daytime window */
    expect(best).toMatchObject({ daytime: true, meanAqi: 90 })
    expect(formatPkTime(best!.start)).toBe('13:00')
    expect(best!.end - best!.start).toBe(2 * hourMs)
  })

  it('uses a night window when no daytime window has data', () => {
    const nightOnly = points.map((p) => {
      const hour = Math.round((p.t - day1) / hourMs) % 24
      return hour >= 7 && hour < 19 ? { ...p, aqi: null } : p
    })
    const best = bestTimeWindow(nightOnly, day1 + 20 * hourMs)
    expect(best?.daytime).toBe(false)
    expect(best?.meanAqi).toBe(60)
  })

  it('skips windows with missing hours', () => {
    const holes = points.map((p, i) => (i % 2 === 0 ? { ...p, aqi: null } : p))
    expect(bestTimeWindow(holes, day1)).toBeNull()
  })

  it('says it plainly', () => {
    const now = day1 + 9 * hourMs
    expect(bestTimeSentence(bestTimeWindow(points, now)!, now)).toBe('Today 13:00 to 15:00.')
    expect(
      bestTimeSentence(
        { start: day1 + 37 * hourMs, end: day1 + 39 * hourMs, meanAqi: 230, daytime: true },
        now,
      ),
    ).toBe(
      'The air stays very unhealthy for the next 24 hours. The least polluted time is tomorrow 13:00 to 15:00.',
    )
  })
})

describe('dailySummaries', () => {
  it('groups hours into Pakistan days and summarises each', () => {
    const now = day1 + 20 * hourMs
    const days = dailySummaries(points, now, 5)
    expect(days.map((d) => d.dateKey)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
    ])
    expect(days[0]).toMatchObject({
      minAqi: 60,
      maxAqi: 180,
      hoursWithData: 24,
      dominantPollutant: 'pm25',
    })
    /* 14 hours at 180 (unhealthy) is the most common category */
    expect(days[0].category).toBe('unhealthy')
  })

  it('marks a day as worse when its average rises by more than 10 percent', () => {
    const rising = makeHours(day1, 3 * 24, (i) => ({ aqi: i < 24 ? 100 : i < 48 ? 104 : 150 }))
    const days = dailySummaries(rising, day1, 3)
    expect(days.map((d) => d.trend)).toEqual([null, 'steady', 'worse'])
  })

  it('breaks a tie between categories towards the worse one', () => {
    const split = makeHours(day1, 24, (i) => ({ aqi: i < 12 ? 40 : 60 }))
    expect(dailySummaries(split, day1, 1)[0].category).toBe('moderate')
  })

  it('gives the highest AQI of tomorrow for alerts', () => {
    expect(tomorrowMaxAqi(points, day1 + 3 * hourMs)).toBe(180)
    expect(tomorrowMaxAqi(points, day1 + 10 * 24 * hourMs)).toBeNull()
  })
})

describe('niceAxisMax', () => {
  it('rounds up to a tidy chart top with some room', () => {
    expect(niceAxisMax(40)).toBe(100)
    expect(niceAxisMax(153)).toBe(200)
    expect(niceAxisMax(280)).toBe(300)
    expect(niceAxisMax(290)).toBe(400)
    expect(niceAxisMax(470)).toBe(500)
    expect(niceAxisMax(620)).toBe(700)
  })
})
