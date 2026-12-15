import { en, type Strings } from '../i18n/en'

/* unit conversion and number formatting for the weather values */

export type TempUnit = 'c' | 'f'
export type WindUnit = 'kmh' | 'ms' | 'mph'

export const windUnitLabels: Record<WindUnit, string> = { kmh: 'km/h', ms: 'm/s', mph: 'mph' }

export function formatTemp(celsius: number | null | undefined, unit: TempUnit): string {
  if (celsius == null) return '--'
  const value = unit === 'f' ? (celsius * 9) / 5 + 32 : celsius
  return `${Math.round(value)}°${unit === 'f' ? 'F' : 'C'}`
}

export function convertWind(kmh: number, unit: WindUnit): number {
  if (unit === 'ms') return kmh / 3.6
  if (unit === 'mph') return kmh / 1.609344
  return kmh
}

export function formatWind(kmh: number | null | undefined, unit: WindUnit): string {
  if (kmh == null) return '--'
  const value = convertWind(kmh, unit)
  const text = unit === 'ms' ? value.toFixed(1) : String(Math.round(value))
  return `${text} ${windUnitLabels[unit]}`
}

const compassPoints = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

/* wind direction is where the wind comes from, in degrees */
export function compassPoint(degrees: number | null | undefined): string | null {
  if (degrees == null) return null
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % 8
  return compassPoints[index]
}

export function compassName(point: string | null, t: Strings = en): string | null {
  return point ? (t.compass[point] ?? null) : null
}

export function formatPercent(value: number | null | undefined): string {
  return value == null ? '--' : `${Math.round(value)}%`
}

export function formatPm(value: number | null | undefined): string {
  if (value == null) return '--'
  return value >= 100 ? String(Math.round(value)) : value.toFixed(1).replace(/\.0$/, '')
}
