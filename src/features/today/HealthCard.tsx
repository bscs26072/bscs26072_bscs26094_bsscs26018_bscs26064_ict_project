import { Icon, type IconName } from '../../components/Icon'
import { Card, CardTitle, InlineNote } from '../../components/ui'
import { useAppState } from '../../hooks/appState'
import { useT } from '../../hooks/useT'
import { categoryFor } from '../../lib/aqi'
import { getHealthAdvice, type AdviceTopic } from '../../lib/health'

const topicIcon: Record<AdviceTopic, IconName> = {
  mask: 'mask',
  windows: 'window',
  exercise: 'run',
  purifier: 'fan',
  commute: 'car',
}

/* what to do today, based on the aqi and the health profile chosen in settings */
export function HealthCard({
  aqi,
  onChangeProfile,
}: {
  aqi: number | null
  onChangeProfile: () => void
}) {
  const t = useT()
  const { settings } = useAppState()
  if (aqi == null) return null
  const advice = getHealthAdvice(categoryFor(aqi).id, settings.profile, t)
  const profile = t.health.profiles[settings.profile]

  return (
    <Card labelledBy="health-title">
      <CardTitle
        id="health-title"
        icon="info"
        action={
          <button
            type="button"
            onClick={onChangeProfile}
            className="min-h-11 rounded-full px-3 text-xs font-semibold text-ink underline-offset-2 hover:underline"
          >
            {t.today.healthFor(profile.label)}
          </button>
        }
      >
        {t.today.healthTitle}
      </CardTitle>
      {advice.profileNote ? <p className="mb-3 text-sm text-muted">{advice.profileNote}</p> : null}
      <ul className="divide-y divide-[var(--line)]">
        {advice.cards.map((card) => (
          <li key={card.topic} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-ink">
              <Icon name={topicIcon[card.topic]} size={18} />
            </span>
            <div>
              <h3 className="text-sm font-semibold">{card.title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-muted">{card.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <InlineNote>{advice.disclaimer}</InlineNote>
      </div>
    </Card>
  )
}
