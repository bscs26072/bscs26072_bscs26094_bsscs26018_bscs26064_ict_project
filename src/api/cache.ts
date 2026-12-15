/*
  a small stale while revalidate cache kept in localStorage.
  data younger than 30 minutes is shown without asking the network again.
  older data is still shown straight away (and when offline), while fresh data is
  fetched in the background. only api responses live here, never personal data.
*/

export const cachePrefix = 'sh:cache:v1:'
export const freshnessMs = 30 * 60 * 1000
const maxEntries = 30

export interface CacheEntry<T> {
  savedAt: number
  data: T
}

export function cacheKey(kind: string, lat: number, lon: number): string {
  return `${cachePrefix}${kind}:${lat.toFixed(2)},${lon.toFixed(2)}`
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function readCache<T>(key: string): CacheEntry<T> | null {
  const store = storage()
  if (!store) return null
  try {
    const raw = store.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CacheEntry<T>
    if (typeof parsed?.savedAt !== 'number' || parsed.data === undefined) return null
    return parsed
  } catch {
    return null
  }
}

function cacheKeys(store: Storage): string[] {
  const keys: string[] = []
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i)
    if (key?.startsWith(cachePrefix)) keys.push(key)
  }
  return keys
}

/* removes the oldest entries so the cache never grows without limit */
function prune(store: Storage, keep: number): void {
  const entries = cacheKeys(store)
    .map((key) => ({ key, savedAt: readCache(key)?.savedAt ?? 0 }))
    .sort((a, b) => b.savedAt - a.savedAt)
  for (const entry of entries.slice(keep)) store.removeItem(entry.key)
}

export function writeCache<T>(key: string, data: T, now: number = Date.now()): void {
  const store = storage()
  if (!store) return
  const value = JSON.stringify({ savedAt: now, data } satisfies CacheEntry<T>)
  try {
    store.setItem(key, value)
    prune(store, maxEntries)
  } catch {
    /* storage is full, drop older entries and try once more */
    try {
      prune(store, Math.floor(maxEntries / 3))
      store.setItem(key, value)
    } catch {
      /* still no room, the app keeps working without the cache */
    }
  }
}

export function isFresh(entry: CacheEntry<unknown> | null, now: number = Date.now()): boolean {
  return !!entry && now - entry.savedAt < freshnessMs
}

export async function clearAllCaches(): Promise<void> {
  const store = storage()
  if (store) for (const key of cacheKeys(store)) store.removeItem(key)
  if (typeof caches !== 'undefined') {
    const names = await caches.keys()
    await Promise.all(names.filter((n) => n.startsWith('sh-')).map((n) => caches.delete(n)))
  }
}
