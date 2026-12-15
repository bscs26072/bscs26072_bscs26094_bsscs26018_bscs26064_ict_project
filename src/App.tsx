import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppHeader, BrandBar } from './components/AppHeader'
import { CityPicker } from './components/CityPicker'
import { HazeLayer } from './components/HazeLayer'
import { TabBar } from './components/TabBar'
import { Skeleton } from './components/ui'
import { TodayScreen } from './features/today/TodayScreen'
import { useAlertSync } from './hooks/useAlertSync'
import { useAppState } from './hooks/appState'
import { useCityData } from './hooks/useCityData'
import { useHashRoute } from './hooks/useHashRoute'
import { useOnlineStatus } from './hooks/useOnlineStatus'
import { useT } from './hooks/useT'
import { categoryFor, displayAqi } from './lib/aqi'
import { resolvePlace } from './lib/cities'

/* the secondary screens load only when they are opened, to keep the first load small */
const ForecastScreen = lazy(() => import('./features/forecast/ForecastScreen'))
const CitiesScreen = lazy(() => import('./features/cities/CitiesScreen'))
const SettingsScreen = lazy(() => import('./features/settings/SettingsScreen'))
const AboutScreen = lazy(() => import('./features/about/AboutScreen'))

function ScreenFallback() {
  return (
    <div className="card p-5" aria-busy="true">
      <Skeleton className="mb-4 h-5 w-40" />
      <Skeleton className="mb-3 h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  )
}

export function App() {
  const t = useT()
  const { place, settings, favorites, toggleFavorite, isDark } = useAppState()
  const [route, navigate] = useHashRoute()
  const online = useOnlineStatus()
  const resolved = useMemo(() => resolvePlace(place, t), [place, t])
  const data = useCityData(resolved)
  const [pickerOpen, setPickerOpen] = useState(false)
  const mainRef = useRef<HTMLElement>(null)

  const aqi = data.model?.current.aqi ?? null
  const categoryId = aqi != null ? categoryFor(aqi).id : null

  const backgroundStatus = useAlertSync({
    enabled: settings.alertsEnabled,
    threshold: settings.alertThreshold,
    place: resolved,
    lang: settings.lang,
    points: data.model?.points ?? null,
    dataUpdatedAt: data.updatedAt,
  })

  /* the sky colour behind everything follows the current aqi category */
  useEffect(() => {
    const root = document.documentElement
    if (categoryId) root.dataset.aqi = categoryId
    else delete root.dataset.aqi
  }, [categoryId])

  useEffect(() => {
    document.title =
      aqi != null ? t.documentTitleWithAqi(resolved.name, displayAqi(aqi)) : t.documentTitle
  }, [aqi, resolved.name, t])

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark ? '#0f172a' : '#0f766e')
  }, [isDark])

  const openPicker = useCallback(() => setPickerOpen(true), [])
  const closePicker = useCallback(() => setPickerOpen(false), [])
  const goToday = useCallback(() => navigate('today'), [navigate])
  const goForecast = useCallback(() => navigate('forecast'), [navigate])
  const goSettings = useCallback(() => navigate('settings'), [navigate])
  const goAbout = useCallback(() => navigate('about'), [navigate])

  const placeScreen = route === 'today' || route === 'forecast'
  const canFavorite = !resolved.isGps

  return (
    <>
      <button
        type="button"
        onClick={() => mainRef.current?.focus()}
        className="sr-only-focusable fixed start-2 top-2 z-50 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink"
      >
        {t.common.skipToContent}
      </button>
      <HazeLayer aqi={aqi} dark={isDark} />

      {placeScreen ? (
        <AppHeader
          place={resolved}
          isFavorite={canFavorite && favorites.includes(resolved.city.id)}
          canFavorite={canFavorite}
          onToggleFavorite={() => toggleFavorite(resolved.city.id)}
          onOpenPicker={openPicker}
          onRefresh={data.refresh}
          status={{
            updatedAt: data.updatedAt,
            isRefreshing: data.isRefreshing,
            isStale: data.isStale,
            online,
            error: data.error,
            now: data.now,
          }}
        />
      ) : (
        <BrandBar />
      )}

      <main
        id="main"
        ref={mainRef}
        tabIndex={-1}
        className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-4 pb-32 outline-none sm:px-6"
      >
        <Suspense fallback={<ScreenFallback />}>
          {route === 'today' ? (
            <TodayScreen
              place={resolved}
              data={data}
              online={online}
              onOpenForecast={goForecast}
              onOpenSettings={goSettings}
              onOpenAbout={goAbout}
            />
          ) : null}
          {route === 'forecast' ? (
            <ForecastScreen
              placeKey={resolved.key}
              data={data}
              online={online}
              onOpenAbout={goAbout}
            />
          ) : null}
          {route === 'cities' ? (
            <CitiesScreen onOpenPicker={openPicker} onShowToday={goToday} />
          ) : null}
          {route === 'settings' ? (
            <SettingsScreen
              backgroundStatus={backgroundStatus}
              onRefreshData={data.refresh}
              onOpenAbout={goAbout}
            />
          ) : null}
          {route === 'about' ? <AboutScreen onBack={goSettings} /> : null}
        </Suspense>
      </main>

      <TabBar route={route} onNavigate={navigate} />
      <CityPicker open={pickerOpen} onClose={closePicker} />
    </>
  )
}
