/*
  safe helpers around localStorage. private browsing and full storage can make
  localStorage throw, the app should keep working in that case, just without saving.
*/

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* nothing else to do, the value lives in memory for this visit */
  }
}

export const storageKeys = {
  settings: 'sh:settings',
  favorites: 'sh:favorites',
  place: 'sh:place',
  compare: 'sh:compare',
} as const
