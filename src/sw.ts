/// <reference lib="webworker" />
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'
import { requestAirQuality } from './api/openMeteo'
import { decideAlert, loadAlertConfig, periodicSyncTag, saveAlertConfig } from './lib/alertsCore'
import { buildHourPoints } from './lib/series'

/*
  the service worker.
  1. it keeps a copy of the app files so the app opens without internet (the urdu
     font is copied the first time it is used, see below).
     api answers are not cached here on purpose: the app keeps its own copy with the
     time it was saved, so it can honestly say how old the numbers are.
  2. on browsers with periodic background sync it checks tomorrow's forecast for
     alerts while the app is closed.
*/

declare const self: ServiceWorkerGlobalScope

interface PeriodicSyncEvent extends ExtendableEvent {
  readonly tag: string
}

self.skipWaiting()
clientsClaim()

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

/* every page address opens the same app shell, also offline */
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))

/*
  the urdu font is large (about 240 kb), so it is left out of the offline copy that
  every visitor downloads. the browser only asks for it when urdu is chosen, and from
  then on a copy is kept here, so urdu also works offline.
*/
const fontCacheName = 'sh-fonts-v1'
registerRoute(
  ({ request, url }) => request.destination === 'font' && url.origin === self.location.origin,
  async ({ request }) => {
    const cache = await caches.open(fontCacheName)
    const saved = await cache.match(request)
    if (saved) return saved
    const response = await fetch(request)
    if (response.ok) await cache.put(request, response.clone())
    return response
  },
)

async function runAlertCheck(): Promise<void> {
  const config = await loadAlertConfig()
  if (!config?.enabled || !config.place) return
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  const aq = await requestAirQuality({ lat: config.place.lat, lon: config.place.lon }, undefined, {
    forecastDays: 2,
    pastDays: 1,
    retries: 1,
  })
  const decision = decideAlert(buildHourPoints(aq, null), Date.now(), config)
  if (!decision?.notify) return
  await self.registration.showNotification(decision.title, {
    body: decision.body,
    tag: decision.key,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
  })
  await saveAlertConfig({ ...config, lastSentKey: decision.key })
}

self.addEventListener('periodicsync', (event) => {
  const syncEvent = event as PeriodicSyncEvent
  if (syncEvent.tag === periodicSyncTag) {
    syncEvent.waitUntil(runAlertCheck().catch(() => undefined))
  }
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const existing = windows[0]
      if (existing) {
        await existing.focus()
        return
      }
      await self.clients.openWindow('/#forecast')
    })(),
  )
})
