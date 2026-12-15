import type { AqiCategoryId } from '../lib/aqi'

/*
  a face icon for each aqi category, so the level is never shown by colour alone.
  the mouth gets sadder as the air gets worse, very unhealthy adds a mask and
  hazardous uses a warning sign.
*/

export function AqiIcon({ category, size = 20 }: { category: AqiCategoryId; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    focusable: false,
  }
  if (category === 'hazardous') {
    return (
      <svg {...common}>
        <path d="M10.3 4.2L2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
        <path d="M12 9.5v4.5M12 17.2h.01" />
      </svg>
    )
  }
  const mouth: Record<Exclude<AqiCategoryId, 'hazardous'>, string> = {
    good: 'M8 14c1.2 1.6 2.5 2.3 4 2.3s2.8-.7 4-2.3',
    moderate: 'M8.5 15.5h7',
    usg: 'M8.5 16c1-.8 2.2-1.2 3.5-1.2s2.5.4 3.5 1.2',
    unhealthy: 'M8 16.8c1.2-1.4 2.5-2 4-2s2.8.6 4 2',
    veryUnhealthy: 'M7 13.5h10v3.2c0 1.2-2.2 2.3-5 2.3s-5-1.1-5-2.3z',
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9.5h.01M15 9.5h.01" strokeWidth={2.6} />
      <path d={mouth[category]} />
    </svg>
  )
}
