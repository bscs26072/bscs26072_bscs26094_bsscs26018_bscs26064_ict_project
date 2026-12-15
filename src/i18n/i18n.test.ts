import { describe, expect, it } from 'vitest'
import { ApiError, describeError } from '../api/http'
import { decideAlert } from '../lib/alertsCore'
import { getHealthAdvice } from '../lib/health'
import { resolvePlace, searchCities } from '../lib/cities'
import { bestTimeSentence } from '../lib/forecast'
import { buildShareText } from '../lib/share'
import { computeSmogRisk } from '../lib/smogRisk'
import { statusText } from '../lib/status'
import { formatAgo, formatPkDayMonth, formatPkWeekday, relativeDayLabel } from '../lib/time'
import { compassName } from '../lib/units'
import { calmWeather, makeHours, pkMidnight } from '../test/factories'
import { en } from './en'
import { getStrings, isLang, languages } from './index'
import { ur } from './ur'

/*
  checks that the urdu text is complete: the same keys as english, nothing left empty,
  and every sentence really written in urdu script. a new english string without an
  urdu translation makes these tests fail.
*/

const urduScript = /[\u0600-\u06FF]/

type Leaf = { path: string; value: unknown }

function leaves(value: unknown, path = ''): Leaf[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${path}[${i}]`))
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k))
  }
  return [{ path, value }]
}

/* sample arguments for every text that is a function, so its result can be checked */
function sampleArgs(fn: (...args: never[]) => unknown, path: string): unknown[] {
  if (path === 'smog.detail') return ['wind', true, { hits: 5, total: 24, limit: 5 }]
  if (path === 'forecast.bestPlain') return ['کل 13:00 سے 15:00 تک', true]
  if (path === 'forecast.bestWhen') return [true, '13:00', '15:00']
  if (path === 'today.modelDifference') return [25, true]
  if (path === 'today.timesWho') return ['3.2', 15, false]
  if (path === 'forecast.dayLabel') return ['پیر', '15 دسمبر', 'مضرِ صحت', 'AQI 160', 'زیادہ']
  if (path === 'forecast.summary') return ['120', '180', 'آج 09:00', 'آج 14:00 سے 16:00 تک۔']
  return Array.from({ length: fn.length }, (_, i) => (i === 0 ? 'لاہور' : 3))
}

/* strings that are the same in both languages on purpose: codes, symbols and names */
const sameInBothLanguages = new Set([
  'meta.lang',
  'meta.locale',
  'meta.dir',
  'common.pkt',
  'aqi.pollutants.pm25.label',
  'aqi.pollutants.pm10.label',
  'aqi.pollutants.no2.label',
  'aqi.pollutants.o3.label',
  'aqi.pollutants.so2.label',
  'aqi.pollutants.co.label',
  'today.meterWho',
  'today.pm25Unit',
  'about.columnAqi',
  'about.columnPm25',
  'about.sensorLink',
  /* copernicus asks for its statement word for word, so it stays in english */
  'about.creditCopernicus',
])

describe('urdu translation', () => {
  const enLeaves = leaves(en)
  const urLeaves = leaves(ur)

  it('has exactly the same keys and list lengths as english', () => {
    expect(urLeaves.map((l) => l.path)).toEqual(enLeaves.map((l) => l.path))
  })

  it('has a function wherever english has one, and text wherever english has text', () => {
    const urByPath = new Map(urLeaves.map((l) => [l.path, l.value]))
    for (const { path, value } of enLeaves) {
      expect(typeof urByPath.get(path), path).toBe(typeof value)
    }
  })

  it('leaves nothing empty except the optional copernicus intro in english', () => {
    for (const { path, value } of urLeaves) {
      if (typeof value === 'string') expect(value.trim().length, path).toBeGreaterThan(0)
    }
    const emptyInEnglish = enLeaves
      .filter((l) => typeof l.value === 'string' && !(l.value as string).trim())
      .map((l) => l.path)
    expect(emptyInEnglish).toEqual(['about.copernicusIntro'])
  })

  it('writes every text and every sentence built from numbers in urdu script', () => {
    const notUrdu: string[] = []
    for (const { path, value } of urLeaves) {
      if (sameInBothLanguages.has(path) || value === null) continue
      const result =
        typeof value === 'function'
          ? (value as (...args: unknown[]) => unknown)(
              ...sampleArgs(value as (...args: never[]) => unknown, path),
            )
          : value
      /* some texts are a lead and a sentence together */
      const text =
        result && typeof result === 'object' ? Object.values(result).join(' ') : String(result)
      if (!urduScript.test(text)) notUrdu.push(path)
    }
    expect(notUrdu).toEqual([])
  })

  it('writes every smog factor explanation in urdu, with and without data', () => {
    for (const id of ['pm25', 'boundaryLayer', 'wind', 'humidity', 'visibility', 'rain'] as const) {
      for (const available of [true, false]) {
        const text = ur.smog.detail(id, available, {
          mean: 80,
          hits: 10,
          total: 16,
          limit: 300,
          lowest: 120,
          totalMm: 0,
        })
        expect(text, `${id} ${available}`).toMatch(urduScript)
      }
    }
  })

  it('keeps numbers, plus signs and units in reading order inside urdu sentences', () => {
    /* left to right isolate marks around the number, and a no-break space before the unit */
    expect(ur.today.withinWho(15)).toContain('\u206615\u00A0µg/m³\u2069')
    expect(ur.forecast.range('301', '500+')).toBe('AQI \u2066301\u2069 سے \u2066500+\u2069')
    expect(ur.about.rangeToOpen(301, 500)).toBe('301 سے \u2066500+\u2069')
    expect(ur.today.meterTen).toBe('\u206610+\u2069 گنا')
    /* english is unchanged */
    expect(en.today.withinWho(15)).toBe('Within the WHO 24-hour guideline of 15 µg/m³.')
    expect(en.forecast.range('301', '500+')).toBe('AQI 301 to 500+')
    expect(en.about.rangeToOpen(301, 500)).toBe('301 to 500+')
  })

  it('switches the page to right to left only for urdu', () => {
    expect(ur.meta).toMatchObject({ lang: 'ur', dir: 'rtl', locale: 'ur-PK' })
    expect(en.meta).toMatchObject({ lang: 'en', dir: 'ltr' })
  })
})

describe('choosing a language', () => {
  it('offers english and urdu, each named in its own script', () => {
    expect(languages).toEqual([
      { id: 'en', name: 'English' },
      { id: 'ur', name: 'اردو' },
    ])
  })

  it('falls back to english for anything unknown', () => {
    expect(getStrings('ur')).toBe(ur)
    expect(getStrings('en')).toBe(en)
    expect(getStrings(undefined)).toBe(en)
    expect(getStrings('fr' as never)).toBe(en)
    expect(isLang('ur')).toBe(true)
    expect(isLang('urdu')).toBe(false)
  })
})

describe('urdu in the app logic', () => {
  const now = pkMidnight('2026-12-15') + 15 * 3600_000

  it('names cities and provinces in urdu and finds them by either name', () => {
    const lahore = resolvePlace({ kind: 'city', cityId: 'lahore' }, ur)
    expect(lahore.name).toBe('لاہور')
    expect(lahore.subtitle).toBe('پنجاب')
    expect(searchCities('لاہ', ur)[0].id).toBe('lahore')
    expect(searchCities('lah', ur)[0].id).toBe('lahore')
    expect(searchCities('سندھ', ur).map((c) => c.id)).toContain('karachi')
    const gps = resolvePlace({ kind: 'gps', lat: 31.5, lon: 74.3, nearestCityId: 'lahore' }, ur)
    expect(gps.name).toBe('میرا مقام')
    expect(gps.subtitle).toBe('لاہور کے قریب')
  })

  it('keeps english names and search exactly as before', () => {
    const lahore = resolvePlace({ kind: 'city', cityId: 'lahore' })
    expect(lahore.name).toBe('Lahore')
    expect(lahore.subtitle).toBe('Punjab')
    expect(searchCities('lah')[0].id).toBe('lahore')
  })

  it('writes days, dates and times ago in urdu', () => {
    expect(relativeDayLabel('2026-12-15', now, now, ur)).toBe('آج')
    expect(relativeDayLabel('2026-12-16', now, now + 86_400_000, ur)).toBe('کل')
    expect(formatPkWeekday(now, 'long', ur.meta.locale)).toMatch(urduScript)
    expect(formatPkDayMonth(now, ur.meta.locale)).toMatch(/15/)
    expect(formatPkDayMonth(now, ur.meta.locale)).toMatch(urduScript)
    expect(formatAgo(now - 5 * 60_000, now, ur)).toBe('5 منٹ پہلے')
    expect(formatAgo(now - 3 * 3600_000, now, ur)).toBe('3 گھنٹے پہلے')
    expect(formatAgo(now - 3600_000, now, ur)).toBe('1 گھنٹہ پہلے')
    expect(formatPkWeekday(now, 'short')).toBe('Tue')
  })

  it('gives health advice, errors, status and compass names in urdu', () => {
    const advice = getHealthAdvice('veryUnhealthy', 'general', ur)
    expect(advice.cards.every((c) => urduScript.test(c.text) && urduScript.test(c.title))).toBe(
      true,
    )
    expect(advice.cards[0].text).toMatch(/N95/)
    expect(advice.disclaimer).toMatch(/ڈاکٹر/)
    expect(describeError(new ApiError('timeout', 'slow'), ur).title).toBe('ڈیٹا سروس سست ہے')
    expect(
      statusText(
        {
          updatedAt: now - 60_000,
          isRefreshing: false,
          isStale: false,
          online: true,
          error: null,
          now,
        },
        ur,
      ).text,
    ).toMatch(/^آخری تازہ کاری \d\d:\d\d PKT$/)
    expect(compassName('NE', ur)).toBe('شمال مشرق')
  })

  it('explains the smog risk with the same numbers in both languages', () => {
    const start = pkMidnight('2026-12-15')
    const day = makeHours(start, 24, () => ({
      aqi: 180,
      pollutants: { pm25: 90, pm10: 150, no2: 20, o3: 10, so2: 5, co: 400 },
      weather: { ...calmWeather, wind: 2, rh: 90, blh: 150, vis: 800 },
    }))
    const risk = computeSmogRisk(day)
    const wind = risk.factors.find((f) => f.id === 'wind')!
    expect(wind.detail).toBe(en.smog.detail('wind', wind.available, wind.facts))
    expect(wind.detail).toBe('Wind under 5 km/h for 24 of 24 hours.')
    expect(ur.smog.detail('wind', wind.available, wind.facts)).toBe(
      '24 میں سے 24 گھنٹوں میں ہوا کی رفتار 5 کلومیٹر فی گھنٹہ سے کم ہے۔',
    )
  })

  it('writes the best time, the share text and alerts in urdu', () => {
    const best = { start: now + 3600_000, end: now + 3 * 3600_000, meanAqi: 120, daytime: true }
    expect(bestTimeSentence(best, now, ur)).toBe('آج 16:00 سے 18:00 تک۔')
    expect(bestTimeSentence(best, now)).toBe('Today 16:00 to 18:00.')

    const share = buildShareText(
      {
        placeName: 'لاہور',
        aqi: 165,
        pm25: 82,
        pm25Avg24h: 75,
        dominant: 'pm25',
        smogLevel: 'high',
        updatedAt: now,
        url: 'https://example.org',
      },
      ur,
    )
    expect(share).toContain('لاہور میں ہوا کا معیار: AQI 165 (مضرِ صحت)۔')
    expect(share).toContain('آج اسموگ کا خطرہ: زیادہ۔')

    const tomorrow = makeHours(pkMidnight('2026-12-16'), 24, () => ({
      aqi: 220,
      aqiSource: 'model',
    }))
    const decision = decideAlert(tomorrow, now, {
      enabled: true,
      threshold: 150,
      place: { name: 'لاہور', lat: 31.52, lon: 74.36 },
      lang: 'ur',
    })
    expect(decision?.notify).toBe(true)
    expect(decision?.title).toBe('لاہور کے لیے ہوا کا الرٹ')
    expect(decision?.body).toMatch(/AQI 220/)
    expect(decision?.body).toMatch(urduScript)
  })
})
