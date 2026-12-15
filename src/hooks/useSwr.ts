import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { freshnessMs, readCache, writeCache } from '../api/cache'
import { ApiError, isApiError } from '../api/http'

/*
  stale while revalidate in one small store.
  1. cached data (from localStorage) is shown at once, even when old or offline.
  2. if it is older than 30 minutes, or there is none, fresh data is fetched.
  3. every screen that asks for the same key shares one entry and one request.
  4. it checks again when the tab becomes visible, the internet comes back, and
     every 5 minutes while the app stays open (the 30 minute rule still applies).
*/

interface Entry {
  data: unknown
  savedAt: number | null
  error: ApiError | null
  inFlight: boolean
}

type Fetcher<T> = (signal: AbortSignal) => Promise<T>

const emptyEntry: Entry = { data: null, savedAt: null, error: null, inFlight: false }
const entries = new Map<string, Entry>()
const listeners = new Map<string, Set<() => void>>()

function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error
  return new ApiError('api_down', error instanceof Error ? error.message : 'Unknown error')
}

function getEntry(key: string): Entry {
  let entry = entries.get(key)
  if (!entry) {
    const cached = readCache<unknown>(key)
    entry = {
      data: cached?.data ?? null,
      savedAt: cached?.savedAt ?? null,
      error: null,
      inFlight: false,
    }
    entries.set(key, entry)
  }
  return entry
}

function setEntry(key: string, patch: Partial<Entry>): void {
  entries.set(key, { ...getEntry(key), ...patch })
  listeners.get(key)?.forEach((listener) => listener())
}

function subscribe(key: string, listener: () => void): () => void {
  let set = listeners.get(key)
  if (!set) {
    set = new Set()
    listeners.set(key, set)
  }
  set.add(listener)
  return () => {
    set.delete(listener)
  }
}

/* fetches when the data is missing or older than 30 minutes (or always, when forced) */
export function revalidate<T>(key: string, fetcher: Fetcher<T>, force = false): void {
  const entry = getEntry(key)
  if (entry.inFlight) return
  if (!force && entry.savedAt != null && Date.now() - entry.savedAt < freshnessMs) return
  setEntry(key, { inFlight: true, error: null })
  /* the request is shared, so it is not cancelled when one screen closes */
  fetcher(new AbortController().signal).then(
    (data) => {
      writeCache(key, data)
      setEntry(key, { data, savedAt: Date.now(), error: null, inFlight: false })
    },
    (error: unknown) => setEntry(key, { error: toApiError(error), inFlight: false }),
  )
}

/* forgets everything held in memory, used by "clear cached data" */
export function clearSwrMemory(): void {
  for (const key of [...entries.keys()]) {
    entries.delete(key)
    listeners.get(key)?.forEach((listener) => listener())
  }
}

export interface SwrState<T> {
  data: T | null
  savedAt: number | null
  error: ApiError | null
  isLoading: boolean
  isRefreshing: boolean
  refresh: () => void
}

export function useSwr<T>(key: string | null, fetcher: Fetcher<T>): SwrState<T> {
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  const subscribeKey = useCallback(
    (listener: () => void) => (key ? subscribe(key, listener) : () => undefined),
    [key],
  )
  const entry = useSyncExternalStore(
    subscribeKey,
    () => (key ? getEntry(key) : emptyEntry),
    () => emptyEntry,
  )

  useEffect(() => {
    if (!key) return
    const check = () => {
      if (document.visibilityState === 'visible') revalidate(key, (s) => fetcherRef.current(s))
    }
    check()
    window.addEventListener('online', check)
    document.addEventListener('visibilitychange', check)
    const timer = window.setInterval(check, 5 * 60 * 1000)
    return () => {
      window.removeEventListener('online', check)
      document.removeEventListener('visibilitychange', check)
      window.clearInterval(timer)
    }
  }, [key])

  const refresh = useCallback(() => {
    if (key) revalidate(key, (s) => fetcherRef.current(s), true)
  }, [key])

  const data = entry.data as T | null
  return {
    data,
    savedAt: entry.savedAt,
    error: entry.error,
    isLoading: !!key && data == null && (entry.inFlight || entry.error == null),
    isRefreshing: entry.inFlight && data != null,
    refresh,
  }
}
