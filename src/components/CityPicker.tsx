import { useId, useMemo, useState } from 'react'
import { BottomSheet } from './BottomSheet'
import { Icon } from './Icon'
import { Button } from './ui'
import { useAppState } from '../hooks/appState'
import { useToast } from '../hooks/toast'
import { useT } from '../hooks/useT'
import {
  cityName,
  getCity,
  placeFromPosition,
  provinceName,
  searchCities,
  type City,
  type Place,
} from '../lib/cities'

/*
  the city chooser: search, favourites first, and "use my location".
  the position from the browser is only used on this device to pick a forecast
  point. it is never sent anywhere except as coordinates to the weather apis.
*/
export function CityPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT()
  const { favorites, toggleFavorite, setPlace, place } = useAppState()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [locating, setLocating] = useState(false)
  const [geoMessage, setGeoMessage] = useState<string | null>(null)
  const inputId = useId()

  const results = useMemo(() => searchCities(query, t), [query, t])
  const favouriteCities = favorites.map((id) => getCity(id)).filter((c): c is City => !!c)

  const choose = (next: Place, message?: string) => {
    setPlace(next)
    setQuery('')
    setGeoMessage(null)
    onClose()
    if (message) toast(message)
  }

  const useMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoMessage(t.picker.noGeolocation)
      return
    }
    setLocating(true)
    setGeoMessage(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false)
        const result = placeFromPosition(position.coords.latitude, position.coords.longitude)
        const nearest = cityName(result.nearest, t)
        choose(result.place, result.snapped ? t.picker.snapped(nearest) : t.picker.near(nearest))
      },
      (error) => {
        setLocating(false)
        setGeoMessage(error.code === error.PERMISSION_DENIED ? t.picker.denied : t.picker.failed)
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60 * 1000 },
    )
  }

  const selectedId = place.kind === 'city' ? place.cityId : null

  const row = (city: City) => {
    const isFav = favorites.includes(city.id)
    const isSelected = city.id === selectedId
    const name = cityName(city, t)
    return (
      <li key={city.id} className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => choose({ kind: 'city', cityId: city.id })}
          aria-current={isSelected ? 'true' : undefined}
          className={`flex min-h-12 flex-1 items-center justify-between rounded-xl px-3 text-start transition-colors hover:bg-accent-soft ${
            isSelected ? 'bg-accent-soft' : ''
          }`}
        >
          <span>
            <span className="block text-[0.95rem] font-medium">{name}</span>
            <span className="block text-xs text-muted">{provinceName(city, t)}</span>
          </span>
          {isSelected ? <Icon name="check" size={18} /> : null}
        </button>
        <button
          type="button"
          onClick={() => toggleFavorite(city.id)}
          aria-pressed={isFav}
          aria-label={isFav ? t.picker.removeFavourite(name) : t.picker.addFavourite(name)}
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent-soft"
        >
          <Icon
            name={isFav ? 'starFilled' : 'star'}
            size={20}
            className={isFav ? 'text-accent' : 'text-muted'}
          />
        </button>
      </li>
    )
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={t.picker.title}>
      <div className="space-y-4">
        <div>
          <label htmlFor={inputId} className="sr-only">
            {t.picker.search}
          </label>
          <div className="flex items-center gap-2 rounded-2xl border border-line px-3">
            <Icon name="search" size={18} className="text-muted" />
            <input
              id={inputId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.picker.search}
              autoComplete="off"
              className="min-h-12 w-full bg-transparent text-base outline-none placeholder:text-muted"
            />
          </div>
        </div>

        <Button
          variant="outline"
          icon="location"
          onClick={useMyLocation}
          disabled={locating}
          className="w-full"
        >
          {locating ? t.picker.finding : t.picker.useMyLocation}
        </Button>
        {geoMessage ? (
          <p role="alert" className="text-sm text-ink">
            {geoMessage}
          </p>
        ) : null}

        {!query && favouriteCities.length ? (
          <div>
            <h3 className="mb-1 px-1 text-xs font-semibold tracking-wide text-muted uppercase">
              {t.picker.favourites}
            </h3>
            <ul>{favouriteCities.map(row)}</ul>
          </div>
        ) : null}

        <div>
          <h3 className="mb-1 px-1 text-xs font-semibold tracking-wide text-muted uppercase">
            {query ? t.picker.results : t.picker.allCities}
          </h3>
          {results.length ? (
            <ul>{results.map(row)}</ul>
          ) : (
            <p className="px-1 py-4 text-sm text-muted">{t.picker.noMatch(query)}</p>
          )}
        </div>
      </div>
    </BottomSheet>
  )
}
