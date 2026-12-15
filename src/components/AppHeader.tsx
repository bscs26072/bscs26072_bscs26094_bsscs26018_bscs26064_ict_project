import { Icon } from './Icon'
import { IconButton } from './ui'
import { useT } from '../hooks/useT'
import { cityName, type ResolvedPlace } from '../lib/cities'
import { statusText, type DataStatus } from '../lib/status'

/* the app name on its own, for the screens that are not about one place */
export function BrandBar() {
  const t = useT()
  return (
    <header className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
      <div className="flex min-h-11 items-center gap-2 text-sm font-semibold tracking-tight text-ink">
        <img src="/favicon.svg" alt="" width={24} height={24} className="rounded-md" />
        <span>{t.appName}</span>
      </div>
    </header>
  )
}

export function AppHeader({
  place,
  isFavorite,
  canFavorite,
  onToggleFavorite,
  onOpenPicker,
  onRefresh,
  status,
}: {
  place: ResolvedPlace
  isFavorite: boolean
  canFavorite: boolean
  onToggleFavorite: () => void
  onOpenPicker: () => void
  onRefresh: () => void
  status: DataStatus
}) {
  const t = useT()
  const line = statusText(status, t)
  const city = cityName(place.city, t)
  return (
    <header className="relative z-10 mx-auto w-full max-w-6xl px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-ink">
          <img src="/favicon.svg" alt="" width={24} height={24} className="rounded-md" />
          <span>{t.appName}</span>
        </div>
        <div className="flex items-center">
          {canFavorite ? (
            <IconButton
              icon={isFavorite ? 'starFilled' : 'star'}
              label={isFavorite ? t.header.removeSaved(city) : t.header.save(city)}
              pressed={isFavorite}
              onClick={onToggleFavorite}
            />
          ) : null}
          <IconButton
            icon="refresh"
            label={t.header.refresh}
            onClick={onRefresh}
            spin={status.isRefreshing}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenPicker}
        className="group -ms-1 mt-1 flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-start"
        aria-haspopup="dialog"
        aria-label={t.header.changeLocation(place.name, place.isGps ? place.subtitle : null)}
      >
        <span className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink sm:text-3xl">
          {place.name}
        </span>
        <Icon
          name="chevronDown"
          size={22}
          className="mt-1 text-muted transition-transform group-hover:translate-y-0.5"
        />
      </button>
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <span>{place.subtitle}</span>
        <span aria-hidden="true">·</span>
        <span
          className={`inline-flex items-center gap-1 ${line.tone === 'warn' ? 'font-medium text-ink' : ''}`}
          role="status"
          aria-live="polite"
        >
          {!status.online ? <Icon name="offline" size={14} /> : <Icon name="clock" size={14} />}
          {line.text}
        </span>
      </p>
    </header>
  )
}
