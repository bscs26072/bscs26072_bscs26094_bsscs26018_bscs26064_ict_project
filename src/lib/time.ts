import { en, type Strings } from '../i18n/en'

/*
  every time in the app is shown in pakistan standard time (asia karachi, utc plus 5),
  no matter what time zone the phone or computer is set to.
  the apis are asked for unix timestamps, and we only turn them into clock times
  here, with the iana zone name, so the result does not depend on the device.
*/

export const pkTimeZone = 'Asia/Karachi'
export const hourMs = 60 * 60 * 1000
export const dayMs = 24 * hourMs

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: pkTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
})

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: pkTimeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/* day and month names follow the interface language, the formatters are made once */
const namedFormatters = new Map<string, Intl.DateTimeFormat>()

function namedFormatter(
  locale: string,
  kind: 'weekdayShort' | 'weekdayLong' | 'dayMonth',
): Intl.DateTimeFormat {
  const key = `${locale}|${kind}`
  let formatter = namedFormatters.get(key)
  if (!formatter) {
    const options: Intl.DateTimeFormatOptions =
      kind === 'dayMonth'
        ? { day: 'numeric', month: 'short' }
        : { weekday: kind === 'weekdayShort' ? 'short' : 'long' }
    formatter = new Intl.DateTimeFormat(locale, { timeZone: pkTimeZone, ...options })
    namedFormatters.set(key, formatter)
  }
  return formatter
}

export interface PkParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  weekday: string
}

export function pkParts(ms: number): PkParts {
  const parts = partsFormatter.formatToParts(new Date(ms))
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ''
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')) % 24,
    minute: Number(get('minute')),
    weekday: get('weekday'),
  }
}

/* a calendar day in pakistan time written as yyyy-mm-dd, used to group hours into days */
export function pkDateKey(ms: number): string {
  const p = pkParts(ms)
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
}

export function pkHour(ms: number): number {
  return pkParts(ms).hour
}

export function pkMonth(ms: number): number {
  return pkParts(ms).month
}

/* clock time like 14:00 */
export function formatPkTime(ms: number): string {
  return timeFormatter.format(new Date(ms))
}

export function formatPkWeekday(
  ms: number,
  style: 'short' | 'long' = 'short',
  locale: string = en.meta.locale,
): string {
  return namedFormatter(locale, style === 'short' ? 'weekdayShort' : 'weekdayLong').format(
    new Date(ms),
  )
}

/* date like 14 Dec (or 14 دسمبر in urdu) */
export function formatPkDayMonth(ms: number, locale: string = en.meta.locale): string {
  return namedFormatter(locale, 'dayMonth').format(new Date(ms))
}

/* label for a day relative to today, like Today, Tomorrow or Wed */
export function relativeDayLabel(
  dateKey: string,
  nowMs: number,
  sampleMs: number,
  t: Strings = en,
): string {
  const today = pkDateKey(nowMs)
  const tomorrow = pkDateKey(nowMs + dayMs)
  if (dateKey === today) return t.common.today
  if (dateKey === tomorrow) return t.common.tomorrow
  return formatPkWeekday(sampleMs, 'short', t.meta.locale)
}

/* short text for how long ago something happened */
export function formatAgo(pastMs: number, nowMs: number, t: Strings = en): string {
  const diff = Math.max(0, nowMs - pastMs)
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return t.common.justNow
  if (minutes < 60) return t.common.minutesAgo(minutes)
  const hours = Math.round(diff / hourMs)
  if (hours < 24) return t.common.hoursAgo(hours)
  return t.common.daysAgo(Math.round(diff / dayMs))
}

/* start of the hour that contains the given moment */
export function floorToHour(ms: number): number {
  return Math.floor(ms / hourMs) * hourMs
}
