import { Icon, type IconName } from './Icon'
import type { Route } from '../hooks/useHashRoute'
import { useT } from '../hooks/useT'

const tabs: { route: Exclude<Route, 'about'>; icon: IconName }[] = [
  { route: 'today', icon: 'today' },
  { route: 'forecast', icon: 'forecast' },
  { route: 'cities', icon: 'cities' },
  { route: 'settings', icon: 'settings' },
]

/* the four main screens, at the bottom where thumbs reach them easily */
export function TabBar({
  route,
  onNavigate,
}: {
  route: Route
  onNavigate: (route: Route) => void
}) {
  const t = useT()
  const active = route === 'about' ? 'settings' : route
  return (
    <nav
      aria-label={t.tabs.label}
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
    >
      <ul className="card tabbar flex w-full max-w-md items-stretch justify-between gap-1 rounded-full p-1.5">
        {tabs.map((tab) => {
          const current = tab.route === active
          return (
            <li key={tab.route} className="flex-1">
              <a
                href={tab.route === 'today' ? '#' : `#${tab.route}`}
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate(tab.route)
                }}
                aria-current={current ? 'page' : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[0.7rem] font-semibold transition-colors duration-200 ${
                  current ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon name={tab.icon} size={20} />
                {t.tabs[tab.route]}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
