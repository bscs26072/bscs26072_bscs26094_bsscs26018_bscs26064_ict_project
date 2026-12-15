import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AppStateContext, defaultSettings, type AppState, type Settings } from '../hooks/appState'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { getStrings, isLang } from '../i18n'
import { defaultCityId, getCity, type Place } from '../lib/cities'
import { loadJson, saveJson, storageKeys } from '../lib/storage'

/*
  holds the choices the person makes (settings, language, chosen city, favourites) and
  saves them in localStorage so they are remembered next time. nothing leaves the device.
*/

function isValidPlace(value: unknown): value is Place {
  if (!value || typeof value !== 'object') return false
  const place = value as Record<string, unknown>
  if (place.kind === 'city') return typeof place.cityId === 'string' && !!getCity(place.cityId)
  if (place.kind === 'gps') {
    return (
      typeof place.lat === 'number' &&
      typeof place.lon === 'number' &&
      typeof place.nearestCityId === 'string'
    )
  }
  return false
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = { ...defaultSettings, ...loadJson<Partial<Settings>>(storageKeys.settings, {}) }
    return isLang(saved.lang) ? saved : { ...saved, lang: defaultSettings.lang }
  })
  const [place, setPlaceState] = useState<Place>(() => {
    const saved = loadJson<unknown>(storageKeys.place, null)
    return isValidPlace(saved) ? saved : { kind: 'city', cityId: defaultCityId }
  })
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJson<string[]>(storageKeys.favorites, []).filter((id) => !!getCity(id)),
  )
  const [compareIds, setCompareState] = useState<string[]>(() =>
    loadJson<string[]>(storageKeys.compare, []).filter((id) => !!getCity(id)),
  )

  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark)

  useEffect(() => saveJson(storageKeys.settings, settings), [settings])
  useEffect(() => saveJson(storageKeys.place, place), [place])
  useEffect(() => saveJson(storageKeys.favorites, favorites), [favorites])
  useEffect(() => saveJson(storageKeys.compare, compareIds), [compareIds])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  /* urdu turns the whole page right to left, numbers and charts stay left to right */
  useEffect(() => {
    const meta = getStrings(settings.lang).meta
    document.documentElement.lang = meta.lang
    document.documentElement.dir = meta.dir
  }, [settings.lang])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...patch }))
  }, [])

  const toggleFavorite = useCallback((cityId: string) => {
    setFavorites((current) =>
      current.includes(cityId) ? current.filter((id) => id !== cityId) : [...current, cityId],
    )
    setCompareState((current) => current.filter((id) => id !== cityId))
  }, [])

  const setCompareIds = useCallback((ids: string[]) => setCompareState(ids.slice(0, 4)), [])

  const value = useMemo<AppState>(
    () => ({
      settings,
      updateSettings,
      place,
      setPlace: setPlaceState,
      favorites,
      toggleFavorite,
      compareIds,
      setCompareIds,
      isDark,
    }),
    [settings, updateSettings, place, favorites, toggleFavorite, compareIds, setCompareIds, isDark],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}
