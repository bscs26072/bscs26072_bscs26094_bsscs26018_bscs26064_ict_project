import { en, type SmogFacts } from '../i18n/en'
import { whoPm25Guideline24h } from './aqi'
import type { HourPoint } from './series'
import { pkHour } from './time'

/*
  smog risk index

  this is an estimate made by the app, not an official warning. it looks at one
  pakistan calendar day and asks how much the weather will help pollution build up
  and stay near the ground. it uses six factors, each scored from 0 (no help to smog)
  to 1 (strong help to smog):

  1. pm2.5 level, weight 0.35
     the daily average pm2.5. 15 or less (the who guideline) scores 0, 75 or more
     scores 1, and values in between scale in a straight line. smog needs particles,
     so this has the biggest weight.

  2. low boundary layer, weight 0.20
     the boundary layer is the bottom layer of air where pollution mixes. when it is
     shallower than 300 m, pollution is squeezed into a thin layer near the ground.
     this matters most at night and early morning, so we only count the hours from
     18:00 to 09:59. the score is the share of those hours below 300 m.

  3. calm wind, weight 0.15
     the share of hours with wind under 5 km/h. calm air does not carry smoke away.

  4. high humidity, weight 0.10
     the share of hours with relative humidity over 70 percent. damp air helps fog
     form and particles grow, which is how winter smog becomes thick.

  5. low visibility, weight 0.10
     the share of hours with visibility under 2 km, a sign that haze or fog is
     already present.

  6. no rain, weight 0.10
     rain washes particles out of the air. less than 0.5 mm in the day scores 1,
     0.5 to 2 mm scores 0.5, and 2 mm or more scores 0.

  the final score is the weighted average of the factors that have data. when the
  model does not send a value (for example boundary layer height), that factor is
  left out and the other weights are scaled up, and the factor is shown as not
  available instead of being guessed.

  levels: score below 0.35 is low, 0.35 to 0.6 is elevated, 0.6 and above is high.

  two safety rules keep the result sensible:
  a. if the air is clean (pm2.5 factor scores 0) the level is never above elevated,
     because still weather alone does not make smog.
  b. if the daily pm2.5 average is 150 or more, smog is already here, so the level
     is never below elevated.
*/

export type SmogLevel = 'low' | 'elevated' | 'high'

export type SmogFactorId = 'pm25' | 'boundaryLayer' | 'wind' | 'humidity' | 'visibility' | 'rain'

export interface SmogFactor {
  id: SmogFactorId
  /* english label and explanation, the screens write them in the chosen language from facts */
  label: string
  weight: number
  score: number | null
  available: boolean
  driving: boolean
  detail: string
  facts: SmogFacts
}

export interface SmogRisk {
  level: SmogLevel
  score: number
  factors: SmogFactor[]
  hoursWithWeather: number
  limitedData: boolean
}

export const smogWeights: Record<SmogFactorId, number> = {
  pm25: 0.35,
  boundaryLayer: 0.2,
  wind: 0.15,
  humidity: 0.1,
  visibility: 0.1,
  rain: 0.1,
}

export const smogThresholds = {
  pm25Clean: whoPm25Guideline24h,
  pm25Severe: 75,
  pm25AlreadySmog: 150,
  boundaryLayerLowM: 300,
  windCalmKmh: 5,
  humidityHighPct: 70,
  visibilityLowM: 2000,
  rainNoneMm: 0.5,
  rainWashMm: 2,
  elevatedFrom: 0.35,
  highFrom: 0.6,
  drivingFrom: 0.5,
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function isNightOrMorning(ms: number): boolean {
  const hour = pkHour(ms)
  return hour >= 18 || hour < 10
}

/* share of hours meeting a test, ignoring hours with no value */
function shareOf(values: (number | null)[], test: (v: number) => boolean) {
  const known = values.filter((v): v is number => v != null)
  if (!known.length) return null
  return {
    share: known.filter(test).length / known.length,
    hits: known.filter(test).length,
    total: known.length,
  }
}

export function levelFromScore(score: number): SmogLevel {
  if (score >= smogThresholds.highFrom) return 'high'
  if (score >= smogThresholds.elevatedFrom) return 'elevated'
  return 'low'
}

function makeFactor(
  id: SmogFactorId,
  score: number | null,
  available: boolean,
  facts: SmogFacts,
): SmogFactor {
  return {
    id,
    label: en.smog.factors[id],
    weight: smogWeights[id],
    score,
    available,
    driving: false,
    detail: en.smog.detail(id, available, facts),
    facts,
  }
}

export function computeSmogRisk(dayHours: readonly HourPoint[]): SmogRisk {
  const t = smogThresholds
  const factors: SmogFactor[] = []
  const weatherHours = dayHours.filter((p) => p.weather != null)

  /* 1. pm2.5 */
  const pm25Values = dayHours.map((p) => p.pollutants.pm25).filter((v): v is number => v != null)
  const pm25Mean = pm25Values.length
    ? pm25Values.reduce((s, v) => s + v, 0) / pm25Values.length
    : null
  factors.push(
    makeFactor(
      'pm25',
      pm25Mean == null ? null : clamp01((pm25Mean - t.pm25Clean) / (t.pm25Severe - t.pm25Clean)),
      pm25Mean != null,
      { mean: pm25Mean },
    ),
  )

  /* 2. boundary layer, night and morning hours only */
  const nightBlh = weatherHours
    .filter((p) => isNightOrMorning(p.t))
    .map((p) => p.weather?.blh ?? null)
  const blh = shareOf(nightBlh, (v) => v < t.boundaryLayerLowM)
  const knownBlh = nightBlh.filter((v): v is number => v != null)
  factors.push(
    makeFactor('boundaryLayer', blh ? blh.share : null, !!blh, {
      hits: blh?.hits,
      total: blh?.total,
      limit: t.boundaryLayerLowM,
      lowest: knownBlh.length ? Math.min(...knownBlh) : undefined,
    }),
  )

  /* 3. wind */
  const wind = shareOf(
    weatherHours.map((p) => p.weather?.wind ?? null),
    (v) => v < t.windCalmKmh,
  )
  factors.push(
    makeFactor('wind', wind ? wind.share : null, !!wind, {
      hits: wind?.hits,
      total: wind?.total,
      limit: t.windCalmKmh,
    }),
  )

  /* 4. humidity */
  const humidity = shareOf(
    weatherHours.map((p) => p.weather?.rh ?? null),
    (v) => v > t.humidityHighPct,
  )
  factors.push(
    makeFactor('humidity', humidity ? humidity.share : null, !!humidity, {
      hits: humidity?.hits,
      total: humidity?.total,
      limit: t.humidityHighPct,
    }),
  )

  /* 5. visibility */
  const visValues = weatherHours.map((p) => p.weather?.vis ?? null)
  const visibility = shareOf(visValues, (v) => v < t.visibilityLowM)
  const knownVis = visValues.filter((v): v is number => v != null)
  factors.push(
    makeFactor('visibility', visibility ? visibility.share : null, !!visibility, {
      hits: visibility?.hits,
      total: visibility?.total,
      limit: t.visibilityLowM / 1000,
      lowest: knownVis.length ? Math.min(...knownVis) / 1000 : undefined,
    }),
  )

  /* 6. rain */
  const rainValues = weatherHours
    .map((p) => p.weather?.precip ?? null)
    .filter((v): v is number => v != null)
  const rainTotal = rainValues.length ? rainValues.reduce((s, v) => s + v, 0) : null
  factors.push(
    makeFactor(
      'rain',
      rainTotal == null ? null : rainTotal < t.rainNoneMm ? 1 : rainTotal < t.rainWashMm ? 0.5 : 0,
      rainTotal != null,
      { totalMm: rainTotal },
    ),
  )

  /* weighted average over the factors that have data */
  const available = factors.filter((f) => f.available && f.score != null)
  const totalWeight = available.reduce((s, f) => s + f.weight, 0)
  const score =
    totalWeight > 0
      ? available.reduce((s, f) => s + f.weight * (f.score as number), 0) / totalWeight
      : 0

  for (const f of factors) f.driving = f.available && (f.score ?? 0) >= t.drivingFrom

  let level = levelFromScore(score)
  const pm25Factor = factors[0]
  /* safety rule a */
  if (pm25Factor.available && pm25Factor.score === 0 && level === 'high') level = 'elevated'
  /* safety rule b */
  if (pm25Mean != null && pm25Mean >= t.pm25AlreadySmog && level === 'low') level = 'elevated'

  /* drivers first, ordered by how much each adds to the score */
  factors.sort((a, b) => {
    if (a.driving !== b.driving) return a.driving ? -1 : 1
    return b.weight * (b.score ?? 0) - a.weight * (a.score ?? 0)
  })

  return {
    level,
    score,
    factors,
    hoursWithWeather: weatherHours.length,
    limitedData: totalWeight < 0.6,
  }
}

/* english names of the levels, the screens take them from the chosen language */
export const smogLevelText: Record<SmogLevel, { label: string; summary: string }> = en.smog.levels
