import { useEffect, useRef, useState } from 'react'
import { checkAlertOnOpen, updateBackgroundCheck, type BackgroundStatus } from '../lib/alerts'
import { loadAlertConfig, saveAlertConfig } from '../lib/alertsCore'
import type { Lang } from '../i18n'
import { getStrings } from '../i18n'
import { cityName, type ResolvedPlace } from '../lib/cities'
import type { HourPoint } from '../lib/series'

/*
  keeps the alert settings in indexeddb (where the service worker can read them),
  asks the browser for background checks where it can, and checks tomorrow's
  forecast whenever new data arrives while the app is open.
*/
export function useAlertSync({
  enabled,
  threshold,
  place,
  lang,
  points,
  dataUpdatedAt,
}: {
  enabled: boolean
  threshold: number
  place: ResolvedPlace
  lang: Lang
  points: readonly HourPoint[] | null
  dataUpdatedAt: number | null
}): BackgroundStatus {
  const [background, setBackground] = useState<BackgroundStatus>('off')
  const saved = useRef<Promise<void>>(Promise.resolve())
  const t = getStrings(lang)
  const name = place.isGps ? t.alerts.placeNear(cityName(place.city, t)) : place.name
  const { lat, lon } = place

  useEffect(() => {
    let cancelled = false
    const task = (async () => {
      const existing = await loadAlertConfig()
      await saveAlertConfig({
        enabled,
        threshold,
        place: { name, lat, lon },
        lastSentKey: existing?.lastSentKey,
        lang,
      })
      const status = await updateBackgroundCheck(enabled)
      if (!cancelled) setBackground(status)
    })()
    saved.current = task.catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [enabled, threshold, name, lat, lon, lang])

  useEffect(() => {
    if (!enabled || !points || dataUpdatedAt == null) return
    /* wait until the latest settings are saved, then check */
    saved.current.then(() => checkAlertOnOpen(points, Date.now())).catch(() => undefined)
  }, [enabled, points, dataUpdatedAt])

  return background
}
