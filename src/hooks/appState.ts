import { createContext, useContext } from 'react'
import type { Lang } from '../i18n'
import type { Place } from '../lib/cities'
import type { HealthProfile } from '../lib/health'
import type { TempUnit, WindUnit } from '../lib/units'

export type ThemeSetting = 'system' | 'light' | 'dark'

export interface Settings {
  lang: Lang
  theme: ThemeSetting
  profile: HealthProfile
  tempUnit: TempUnit
  windUnit: WindUnit
  alertsEnabled: boolean
  alertThreshold: number
}

export const defaultSettings: Settings = {
  lang: 'en',
  theme: 'system',
  profile: 'general',
  tempUnit: 'c',
  windUnit: 'kmh',
  alertsEnabled: false,
  alertThreshold: 150,
}

export interface AppState {
  settings: Settings
  updateSettings: (patch: Partial<Settings>) => void
  place: Place
  setPlace: (place: Place) => void
  favorites: string[]
  toggleFavorite: (cityId: string) => void
  compareIds: string[]
  setCompareIds: (ids: string[]) => void
  isDark: boolean
}

export const AppStateContext = createContext<AppState | null>(null)

export function useAppState(): AppState {
  const value = useContext(AppStateContext)
  if (!value) throw new Error('useAppState must be used inside AppStateProvider')
  return value
}
