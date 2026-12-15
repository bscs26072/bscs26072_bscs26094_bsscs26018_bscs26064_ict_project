import { decideAlert, loadAlertConfig, periodicSyncTag, saveAlertConfig } from './alertsCore'
import type { HourPoint } from './series'

/* the parts of the alert system that only run in the page (not in the service worker) */

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!notificationsSupported()) return 'denied'
  if (Notification.permission !== 'default') return Notification.permission
  return Notification.requestPermission()
}

export async function showAlertNotification(
  title: string,
  body: string,
  tag: string,
): Promise<void> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  const options: NotificationOptions = {
    body,
    tag,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
  }
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration) {
      await registration.showNotification(title, options)
      return
    }
  } catch {
    /* fall back to a page notification below */
  }
  new Notification(title, options)
}

/* the check that runs when the app opens */
export async function checkAlertOnOpen(points: readonly HourPoint[], nowMs: number): Promise<void> {
  const config = await loadAlertConfig()
  if (!config) return
  const decision = decideAlert(points, nowMs, config)
  if (!decision?.notify) return
  await showAlertNotification(decision.title, decision.body, decision.key)
  await saveAlertConfig({ ...config, lastSentKey: decision.key })
}

interface PeriodicSyncManager {
  register(tag: string, options?: { minInterval: number }): Promise<void>
  unregister(tag: string): Promise<void>
}

export type BackgroundStatus = 'registered' | 'unsupported' | 'not-allowed' | 'off'

/* asks the browser to run the alert check in the background, where supported */
export async function updateBackgroundCheck(enabled: boolean): Promise<BackgroundStatus> {
  try {
    if (!('serviceWorker' in navigator)) return 'unsupported'
    const registration = await navigator.serviceWorker.ready
    const periodicSync = (
      registration as ServiceWorkerRegistration & { periodicSync?: PeriodicSyncManager }
    ).periodicSync
    if (!periodicSync) return 'unsupported'
    if (!enabled) {
      await periodicSync.unregister(periodicSyncTag)
      return 'off'
    }
    const permission = await navigator.permissions.query({
      name: 'periodic-background-sync' as PermissionName,
    })
    if (permission.state !== 'granted') return 'not-allowed'
    await periodicSync.register(periodicSyncTag, { minInterval: 12 * 60 * 60 * 1000 })
    return 'registered'
  } catch {
    return 'unsupported'
  }
}
