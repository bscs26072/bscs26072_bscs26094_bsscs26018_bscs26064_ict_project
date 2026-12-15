import { getStrings, type Lang } from '../i18n'
import { displayAqi } from './aqi'
import { tomorrowMaxAqi } from './forecast'
import { kvGet, kvSet } from './kv'
import type { HourPoint } from './series'
import { dayMs, pkDateKey } from './time'

/*
  air quality alerts without any server.
  1. every time the app opens with fresh data, it checks tomorrow's forecast for the
     chosen place and shows a notification if it goes above the threshold.
  2. on browsers that support periodic background sync (chrome and edge on android
     and desktop, for an installed app) the service worker repeats that check about
     twice a day even when the app is closed. the browser decides the exact timing.
  each alert is sent once per place, day and threshold, so it does not repeat.
  this file holds the parts shared by the page and the service worker.
*/

export interface AlertPlace {
  name: string
  lat: number
  lon: number
}

export interface AlertConfig {
  enabled: boolean
  threshold: number
  place: AlertPlace | null
  lastSentKey?: string
  /* the interface language, so notifications use it too */
  lang?: Lang
}

export const alertConfigKey = 'alert-config'
export const periodicSyncTag = 'sh-aqi-check'
export const alertThresholds = [100, 150, 200, 300] as const

export function alertKey(place: AlertPlace, dateKey: string, threshold: number): string {
  return `${place.lat.toFixed(2)},${place.lon.toFixed(2)}|${dateKey}|${threshold}`
}

export interface AlertDecision {
  notify: boolean
  key: string
  maxAqi: number | null
  title: string
  body: string
}

export function decideAlert(
  points: readonly HourPoint[],
  nowMs: number,
  config: AlertConfig,
): AlertDecision | null {
  if (!config.enabled || !config.place) return null
  const maxAqi = tomorrowMaxAqi(points, nowMs)
  const key = alertKey(config.place, pkDateKey(nowMs + dayMs), config.threshold)
  const notify = maxAqi != null && maxAqi > config.threshold && config.lastSentKey !== key
  const t = getStrings(config.lang)
  return {
    notify,
    key,
    maxAqi,
    title: t.alerts.title(config.place.name),
    body: maxAqi == null ? '' : t.alerts.body(displayAqi(maxAqi), config.threshold),
  }
}

export async function loadAlertConfig(): Promise<AlertConfig | undefined> {
  try {
    return await kvGet<AlertConfig>(alertConfigKey)
  } catch {
    return undefined
  }
}

export async function saveAlertConfig(config: AlertConfig): Promise<void> {
  try {
    await kvSet(alertConfigKey, config)
  } catch {
    /* indexeddb is not available, alerts then only work while the app is open */
  }
}
