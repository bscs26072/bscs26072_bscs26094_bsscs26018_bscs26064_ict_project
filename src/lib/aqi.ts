import { en } from '../i18n/en'

/*
  us epa air quality index helpers.
  the category ranges and colours follow the epa technical assistance document.
  the particle breakpoints are the ones epa adopted in 2024 (pm2.5 good now ends at 9.0,
  and the two hazardous bands were merged into one). open-meteo uses the same tables
  for its us_aqi values, so our fallback calculation gives matching numbers.
*/

export type AqiCategoryId =
  'good' | 'moderate' | 'usg' | 'unhealthy' | 'veryUnhealthy' | 'hazardous'

export interface AqiCategory {
  id: AqiCategoryId
  label: string
  /* order from 0 (good) to 5 (hazardous) */
  level: number
  min: number
  max: number | null
  /* official epa colour */
  color: string
  /* text colour that passes wcag aa on top of the epa colour */
  onColor: string
  summary: string
}

export const aqiCategories: readonly AqiCategory[] = [
  {
    id: 'good',
    label: en.aqi.categories.good.label,
    level: 0,
    min: 0,
    max: 50,
    color: '#00E400',
    onColor: '#0b1b10',
    summary: en.aqi.categories.good.summary,
  },
  {
    id: 'moderate',
    label: en.aqi.categories.moderate.label,
    level: 1,
    min: 51,
    max: 100,
    color: '#FFFF00',
    onColor: '#1c1c05',
    summary: en.aqi.categories.moderate.summary,
  },
  {
    id: 'usg',
    label: en.aqi.categories.usg.label,
    level: 2,
    min: 101,
    max: 150,
    color: '#FF7E00',
    onColor: '#1f1100',
    summary: en.aqi.categories.usg.summary,
  },
  {
    id: 'unhealthy',
    label: en.aqi.categories.unhealthy.label,
    level: 3,
    min: 151,
    max: 200,
    color: '#FF0000',
    onColor: '#000000',
    summary: en.aqi.categories.unhealthy.summary,
  },
  {
    id: 'veryUnhealthy',
    label: en.aqi.categories.veryUnhealthy.label,
    level: 4,
    min: 201,
    max: 300,
    color: '#8F3F97',
    onColor: '#ffffff',
    summary: en.aqi.categories.veryUnhealthy.summary,
  },
  {
    id: 'hazardous',
    label: en.aqi.categories.hazardous.label,
    level: 5,
    min: 301,
    max: null,
    color: '#7E0023',
    onColor: '#ffffff',
    summary: en.aqi.categories.hazardous.summary,
  },
]

export function categoryFor(aqi: number): AqiCategory {
  const rounded = Math.round(aqi)
  if (rounded <= 50) return aqiCategories[0]
  if (rounded <= 100) return aqiCategories[1]
  if (rounded <= 150) return aqiCategories[2]
  if (rounded <= 200) return aqiCategories[3]
  if (rounded <= 300) return aqiCategories[4]
  return aqiCategories[5]
}

export function categoryById(id: AqiCategoryId): AqiCategory {
  return aqiCategories.find((c) => c.id === id) ?? aqiCategories[0]
}

/* the aqi scale officially stops at 500, above that we show 500+ */
export const aqiDisplayCap = 500

/*
  where a value sits on a bar where each of the six categories has the same width,
  from 0 (left end) to 1 (right end). values above 500 stay at the right end.
*/
export function aqiScalePosition(aqi: number): number {
  const category = categoryFor(aqi)
  const index = aqiCategories.indexOf(category)
  const low = index === 0 ? 0 : (aqiCategories[index - 1].max as number)
  const high = category.max ?? aqiDisplayCap
  const within = Math.min(1, Math.max(0, (Math.round(aqi) - low) / (high - low)))
  return (index + within) / aqiCategories.length
}

export function displayAqi(aqi: number | null | undefined): string {
  if (aqi == null || Number.isNaN(aqi)) return '--'
  const rounded = Math.round(aqi)
  return rounded > aqiDisplayCap ? `${aqiDisplayCap}+` : String(rounded)
}

export interface Breakpoint {
  cLow: number
  cHigh: number
  iLow: number
  iHigh: number
}

/* how thick the background haze is drawn, 0 (none) at aqi 40 or less, 1 (full) from 300 */
export function hazeDensity(aqi: number | null): number {
  if (aqi == null) return 0
  return Math.min(1, Math.max(0, (aqi - 40) / 260))
}

/* pm2.5 24 hour breakpoints in micrograms per cubic metre (epa, may 2024) */
export const pm25Breakpoints: readonly Breakpoint[] = [
  { cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 500 },
]

/* pm10 24 hour breakpoints in micrograms per cubic metre (epa, may 2024) */
export const pm10Breakpoints: readonly Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
]

/* epa says to cut (not round) the concentration to the reporting precision first */
export function truncateTo(value: number, decimals: number): number {
  const factor = 10 ** decimals
  /* the small nudge stops values like 35.4 becoming 35.399999 in binary */
  return Math.floor(value * factor + 1e-9) / factor
}

/*
  turns a concentration into an aqi value with the standard linear formula.
  values above the top breakpoint are beyond the official index, we keep
  extending the last line so the number still grows, and the ui shows 500+.
*/
export function aqiFromConcentration(
  concentration: number | null | undefined,
  table: readonly Breakpoint[],
  decimals: number,
): number | null {
  if (concentration == null || Number.isNaN(concentration) || concentration < 0) return null
  const c = truncateTo(concentration, decimals)
  for (const bp of table) {
    if (c >= bp.cLow && c <= bp.cHigh) {
      return Math.round(((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (c - bp.cLow) + bp.iLow)
    }
  }
  const last = table[table.length - 1]
  if (c > last.cHigh) {
    return Math.round(
      ((last.iHigh - last.iLow) / (last.cHigh - last.cLow)) * (c - last.cLow) + last.iLow,
    )
  }
  return null
}

export function pm25ToAqi(concentration: number | null | undefined): number | null {
  return aqiFromConcentration(concentration, pm25Breakpoints, 1)
}

export function pm10ToAqi(concentration: number | null | undefined): number | null {
  return aqiFromConcentration(concentration, pm10Breakpoints, 0)
}

export type PollutantId = 'pm25' | 'pm10' | 'no2' | 'o3' | 'so2' | 'co'

export const pollutantIds: readonly PollutantId[] = ['pm25', 'pm10', 'no2', 'o3', 'so2', 'co']

/* english labels, the screens take them from the chosen language instead */
export const pollutantInfo: Record<PollutantId, { label: string; name: string }> = en.aqi.pollutants

/* the pollutant with the highest sub index sets the overall aqi */
export function dominantPollutant(
  subIndices: Partial<Record<PollutantId, number | null>>,
): PollutantId | null {
  let best: PollutantId | null = null
  let bestValue = -Infinity
  for (const id of pollutantIds) {
    const value = subIndices[id]
    if (value != null && !Number.isNaN(value) && value > bestValue) {
      best = id
      bestValue = value
    }
  }
  return best
}

/* who 2021 global air quality guideline for 24 hour mean pm2.5 */
export const whoPm25Guideline24h = 15

/* how many times above the who guideline a pm2.5 value is */
export function whoMultiple(pm25: number | null | undefined): number | null {
  if (pm25 == null || Number.isNaN(pm25)) return null
  return pm25 / whoPm25Guideline24h
}

/* wcag contrast ratio between two hex colours, used in tests to prove readability */
export function contrastRatio(hexA: string, hexB: string): number {
  const luminance = (hex: string) => {
    const value = hex.replace('#', '')
    const channels = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
    const linear = channels.map((ch) =>
      ch <= 0.03928 ? ch / 12.92 : ((ch + 0.055) / 1.055) ** 2.4,
    )
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  }
  const a = luminance(hexA)
  const b = luminance(hexB)
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return (hi + 0.05) / (lo + 0.05)
}
