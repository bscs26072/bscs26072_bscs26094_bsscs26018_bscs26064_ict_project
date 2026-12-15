import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { useT } from '../../hooks/useT'
import { isSmogSeasonMonth, smogSeasonId, type City } from '../../lib/cities'
import { loadJson, saveJson } from '../../lib/storage'
import { pkParts } from '../../lib/time'

const dismissKey = 'sh:season-banner-dismissed'

/* a quiet note during the winter smog months, for cities where smog usually builds */
export function SeasonBanner({ city, now }: { city: City; now: number }) {
  const t = useT()
  const { year, month } = pkParts(now)
  const seasonId = smogSeasonId(year, month)
  const [dismissed, setDismissed] = useState(
    () => loadJson<string | null>(dismissKey, null) === seasonId,
  )
  if (dismissed || !city.smogSeason || !isSmogSeasonMonth(month)) return null

  return (
    <aside
      aria-label={t.today.seasonLabel}
      className="fade-in flex items-start gap-3 rounded-2xl border border-line bg-[var(--surface)] px-4 py-3 text-sm"
    >
      <Icon name="layers" size={18} className="mt-0.5 shrink-0 text-muted" />
      <p className="flex-1 leading-relaxed">{t.today.seasonBanner}</p>
      <button
        type="button"
        onClick={() => {
          saveJson(dismissKey, seasonId)
          setDismissed(true)
        }}
        aria-label={t.today.seasonHide}
        className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-accent-soft"
      >
        <Icon name="close" size={18} />
      </button>
    </aside>
  )
}
