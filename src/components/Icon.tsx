import type { ReactNode, SVGProps } from 'react'

/*
  simple line icons drawn on a 24 by 24 grid.
  they are decorative by default (hidden from screen readers), so every icon is
  always paired with visible text or an aria label on its button.
*/

export type IconName =
  | 'today'
  | 'forecast'
  | 'cities'
  | 'settings'
  | 'refresh'
  | 'share'
  | 'star'
  | 'starFilled'
  | 'location'
  | 'search'
  | 'close'
  | 'info'
  | 'chevronRight'
  | 'chevronDown'
  | 'trendUp'
  | 'trendDown'
  | 'trendFlat'
  | 'arrowUp'
  | 'droplet'
  | 'thermometer'
  | 'wind'
  | 'alert'
  | 'check'
  | 'sensor'
  | 'mask'
  | 'window'
  | 'run'
  | 'fan'
  | 'car'
  | 'clock'
  | 'offline'
  | 'external'
  | 'layers'
  | 'eye'
  | 'rain'
  | 'particles'
  | 'bell'
  | 'compare'

const paths: Record<IconName, ReactNode> = {
  today: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  forecast: <path d="M3 3v18h18M7 15l4-4 3 3 5-6" />,
  cities: (
    <>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  refresh: (
    <path d="M21 12a9 9 0 0 1-15.4 6.4L3 16M3 12a9 9 0 0 1 15.4-6.4L21 8M21 3v5h-5M3 21v-5h5" />
  ),
  share: (
    <>
      <path d="M12 3v12M7 8l5-5 5 5" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </>
  ),
  star: <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" />,
  starFilled: (
    <path
      d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"
      fill="currentColor"
    />
  ),
  location: (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  chevronRight: <path d="M9 6l6 6-6 6" />,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  trendUp: <path d="M4 16l6-6 4 4 6-6M14 8h6v6" />,
  trendDown: <path d="M4 8l6 6 4-4 6 6M14 16h6v-6" />,
  trendFlat: <path d="M5 12h14" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  droplet: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />,
  thermometer: (
    <>
      <path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z" />
      <path d="M12 11v6" />
    </>
  ),
  wind: <path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7" />,
  alert: (
    <>
      <path d="M10.3 4.2L2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
      <path d="M12 9.5v4M12 17h.01" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  sensor: (
    <>
      <circle cx="12" cy="10" r="2" />
      <path d="M12 12v9M8.5 6.5a5 5 0 0 0 0 7M15.5 6.5a5 5 0 0 1 0 7M5.6 3.6a9 9 0 0 0 0 12.8M18.4 3.6a9 9 0 0 1 0 12.8" />
    </>
  ),
  mask: (
    <>
      <path d="M4 8.5c2.5-1 5-1.5 8-1.5s5.5.5 8 1.5v4c0 3.5-3.6 6.5-8 6.5s-8-3-8-6.5z" />
      <path d="M4 10H2.5M20 10h1.5M8 11h8M8.5 14h7" />
    </>
  ),
  window: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M12 3v18M4 12h16" />
    </>
  ),
  run: (
    <>
      <circle cx="14" cy="4.5" r="1.8" />
      <path d="M7 21l3.5-6 3 2.5V22M9.5 12.5l1.5-4.5 4 2 2.5 3M11 8l-4 1.5-1 3.5" />
    </>
  ),
  fan: (
    <>
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 10.5c-1-3-1-7 2-7.5 2.5-.4 3 2.5 1 4.5M13.5 12c3-1 7-1 7.5 2 .4 2.5-2.5 3-4.5 1M12 13.5c1 3 1 7-2 7.5-2.5.4-3-2.5-1-4.5M10.5 12c-3 1-7 1-7.5-2-.4-2.5 2.5-3 4.5-1" />
    </>
  ),
  car: (
    <>
      <path d="M5 16V11l2-5h10l2 5v5" />
      <path d="M3 16h18v3H3z" />
      <path d="M5 11h14" />
      <circle cx="7.5" cy="13.5" r=".6" fill="currentColor" />
      <circle cx="16.5" cy="13.5" r=".6" fill="currentColor" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  offline: (
    <>
      <path d="M2 2l20 20" />
      <path d="M8.5 5.5A6 6 0 0 1 17.6 9 4.5 4.5 0 0 1 21 13.4M17 19H7a5 5 0 0 1-1.6-9.7" />
    </>
  ),
  external: (
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  ),
  layers: <path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5" />,
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  rain: (
    <>
      <path d="M7 15a5 5 0 1 1 1.6-9.7A6 6 0 0 1 20 9a4 4 0 0 1-2 6" />
      <path d="M9 18l-1 3M13 18l-1 3M17 18l-1 3" />
    </>
  ),
  particles: (
    <>
      <circle cx="6" cy="7" r="1.6" />
      <circle cx="12" cy="5" r="1.1" />
      <circle cx="17.5" cy="8.5" r="1.9" />
      <circle cx="8.5" cy="13" r="1.2" />
      <circle cx="14" cy="13.5" r="1.6" />
      <circle cx="6.5" cy="18.5" r="1.4" />
      <circle cx="12.5" cy="19" r="1" />
      <circle cx="18" cy="17" r="1.3" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  compare: (
    <>
      <rect x="3" y="10" width="4" height="11" rx="1" />
      <rect x="10" y="4" width="4" height="17" rx="1" />
      <rect x="17" y="13" width="4" height="8" rx="1" />
    </>
  ),
}

export function Icon({
  name,
  size = 20,
  title,
  ...rest
}: { name: IconName; size?: number; title?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {paths[name]}
    </svg>
  )
}
