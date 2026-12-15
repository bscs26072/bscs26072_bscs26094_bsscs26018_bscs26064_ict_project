import { useCallback, useSyncExternalStore } from 'react'

/*
  a very small router based on the part of the address after #.
  it keeps the back button working between tabs without any router library.
*/

export type Route = 'today' | 'forecast' | 'cities' | 'settings' | 'about'

const routes: readonly Route[] = ['today', 'forecast', 'cities', 'settings', 'about']

function readRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return (routes as readonly string[]).includes(hash) ? (hash as Route) : 'today'
}

export function useHashRoute(): [Route, (route: Route) => void] {
  const route = useSyncExternalStore(
    (onChange) => {
      window.addEventListener('hashchange', onChange)
      return () => window.removeEventListener('hashchange', onChange)
    },
    readRoute,
    () => 'today' as Route,
  )
  const navigate = useCallback((next: Route) => {
    if (readRoute() === next) return
    window.location.hash = next === 'today' ? '' : next
    window.scrollTo({ top: 0 })
  }, [])
  return [route, navigate]
}
