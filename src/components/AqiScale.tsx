import { aqiCategories, aqiScalePosition } from '../lib/aqi'

/*
  the six epa categories as one bar with a marker at the current value. like the
  charts, it is a number line that reads left to right in urdu too.
  every category gets the same width so the low bands stay readable, and the marker
  sits at the right place inside its own band. the words next to the big number
  already say the category, so this bar is hidden from screen readers.
*/

export function AqiScale({ aqi }: { aqi: number | null }) {
  const position = aqi == null ? null : aqiScalePosition(aqi)
  const ticks = aqiCategories
    .slice(0, -1)
    .map((c, i) => ({ value: c.max as number, at: (i + 1) / aqiCategories.length }))
  return (
    <div aria-hidden="true" dir="ltr" className="select-none">
      <div className="relative">
        <div className="flex h-2.5 overflow-hidden rounded-full">
          {aqiCategories.map((c) => (
            <span key={c.id} className="h-full flex-1" style={{ backgroundColor: c.color }} />
          ))}
        </div>
        {position != null ? (
          <span
            className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[var(--surface-solid)] bg-[var(--ink)] shadow-md transition-[left] duration-300"
            style={{ left: `${position * 100}%` }}
          />
        ) : null}
      </div>
      <div className="relative mt-1.5 h-4 text-[0.68rem] text-muted">
        <span className="absolute left-0">0</span>
        {ticks.map((t) => (
          <span
            key={t.value}
            className="num absolute -translate-x-1/2"
            style={{ left: `${t.at * 100}%` }}
          >
            {t.value}
          </span>
        ))}
        <span className="absolute right-0">500</span>
      </div>
    </div>
  )
}
