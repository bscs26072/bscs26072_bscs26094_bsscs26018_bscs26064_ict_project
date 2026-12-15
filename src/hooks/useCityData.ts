import { useCallback, useMemo } from 'react'
import { cacheKey, freshnessMs } from '../api/cache'
import { requestAirQuality, requestWeather } from '../api/openMeteo'
import type { AirQualityResponse, WeatherResponse } from '../api/schemas'
import type { ApiError } from '../api/http'
import type { ResolvedPlace } from '../lib/cities'
import {
  bestTimeWindow,
  dailySummaries,
  groupByDay,
  type BestWindow,
  type DaySummary,
} from '../lib/forecast'
import { buildCityModel, type CityModel } from '../lib/series'
import { computeSmogRisk, type SmogRisk } from '../lib/smogRisk'
import { floorToHour, pkDateKey } from '../lib/time'
import { useNow } from './useNow'
import { useSwr } from './useSwr'

export interface CityInsights {
  days: DaySummary[]
  smogByDay: Map<string, SmogRisk>
  todaySmog: SmogRisk | null
  best: BestWindow | null
}

export interface CityData {
  model: CityModel | null
  insights: CityInsights | null
  updatedAt: number | null
  isLoading: boolean
  isRefreshing: boolean
  isStale: boolean
  error: ApiError | null
  weatherError: ApiError | null
  refresh: () => void
  now: number
}

/* everything the screens need for one place: air quality, weather and derived insights */
export function useCityData(place: ResolvedPlace | null): CityData {
  const now = useNow(60_000)
  const coords = place ? { lat: place.lat, lon: place.lon } : null
  const lat = coords?.lat
  const lon = coords?.lon

  const aq = useSwr<AirQualityResponse>(
    lat != null && lon != null ? cacheKey('aq', lat, lon) : null,
    (signal) => requestAirQuality({ lat: lat as number, lon: lon as number }, signal),
  )
  const wx = useSwr<WeatherResponse>(
    lat != null && lon != null ? cacheKey('wx', lat, lon) : null,
    (signal) => requestWeather({ lat: lat as number, lon: lon as number }, signal),
  )

  /* the derived numbers only change when new data arrives or a new hour starts */
  const hour = floorToHour(now)
  const model = useMemo(
    () => (aq.data ? buildCityModel(aq.data, wx.data, hour) : null),
    [aq.data, wx.data, hour],
  )

  const insights = useMemo<CityInsights | null>(() => {
    if (!model) return null
    const days = dailySummaries(model.points, hour, 5)
    const grouped = groupByDay(model.points)
    const smogByDay = new Map<string, SmogRisk>()
    for (const day of days) {
      const hours = grouped.get(day.dateKey) ?? []
      if (hours.length) smogByDay.set(day.dateKey, computeSmogRisk(hours))
    }
    return {
      days,
      smogByDay,
      todaySmog: smogByDay.get(pkDateKey(hour)) ?? null,
      best: bestTimeWindow(model.points, hour),
    }
  }, [model, hour])

  const aqRefresh = aq.refresh
  const wxRefresh = wx.refresh
  const refresh = useCallback(() => {
    aqRefresh()
    wxRefresh()
  }, [aqRefresh, wxRefresh])

  return {
    model,
    insights,
    updatedAt: aq.savedAt,
    isLoading: aq.isLoading,
    isRefreshing: aq.isRefreshing || wx.isRefreshing,
    isStale: aq.savedAt != null && now - aq.savedAt > freshnessMs,
    error: aq.error,
    weatherError: wx.error,
    refresh,
    now,
  }
}

export interface CityAirSummary {
  aqi: number | null
  days: DaySummary[]
  updatedAt: number | null
  isLoading: boolean
  error: ApiError | null
  refresh: () => void
}

/*
  air quality only (no weather), for the compare view. it uses the same cache entry
  as useCityData, so a city that was already opened shows at once.
*/
export function useCityAirQuality(place: ResolvedPlace | null, now: number): CityAirSummary {
  const lat = place?.lat
  const lon = place?.lon
  const aq = useSwr<AirQualityResponse>(
    lat != null && lon != null ? cacheKey('aq', lat, lon) : null,
    (signal) => requestAirQuality({ lat: lat as number, lon: lon as number }, signal),
  )
  const hour = floorToHour(now)
  const summary = useMemo(() => {
    if (!aq.data) return null
    const model = buildCityModel(aq.data, null, hour)
    return { aqi: model.current.aqi, days: dailySummaries(model.points, hour, 5) }
  }, [aq.data, hour])

  return {
    aqi: summary?.aqi ?? null,
    days: summary?.days ?? [],
    updatedAt: aq.savedAt,
    isLoading: aq.isLoading,
    error: aq.error,
    refresh: aq.refresh,
  }
}
