import { useT } from '../hooks/useT'
import { categoryFor } from '../lib/aqi'

/*
  a tiny line of aqi values for the compare view. the dots take the aqi colour, and
  the full numbers are given to screen readers through the aria label.
*/
export function Sparkline({
  values,
  labels,
  width = 132,
  height = 40,
  label,
}: {
  values: (number | null)[]
  labels?: string[]
  width?: number
  height?: number
  label: string
}) {
  const t = useT()
  const known = values.filter((v): v is number => v != null)
  if (known.length < 2) {
    return <span className="text-xs text-muted">{t.sparkline.notEnough}</span>
  }
  const max = Math.max(...known, 100)
  const pad = 5
  const x = (i: number) => pad + (i * (width - pad * 2)) / Math.max(1, values.length - 1)
  const y = (v: number) => height - pad - (v / max) * (height - pad * 2)
  let d = ''
  values.forEach((v, i) => {
    if (v == null) return
    d += `${d && values[i - 1] != null ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`
  })
  const described = values
    .map(
      (v, i) =>
        `${labels?.[i] ?? t.sparkline.day(i + 1)}: ${v == null ? t.sparkline.noData : Math.round(v)}`,
    )
    .join(t.common.listJoin)
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t.sparkline.label(label, described)}
    >
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.55}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {values.map((v, i) =>
        v == null ? null : (
          <circle
            key={i}
            cx={x(i)}
            cy={y(v)}
            r={3.4}
            fill={categoryFor(v).color}
            stroke="var(--surface-solid)"
            strokeWidth={1.2}
          />
        ),
      )}
    </svg>
  )
}
