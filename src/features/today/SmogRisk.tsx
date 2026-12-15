import { useState } from 'react'
import { BottomSheet } from '../../components/BottomSheet'
import { Icon, type IconName } from '../../components/Icon'
import { Button, Card, CardTitle, InlineNote } from '../../components/ui'
import { useT } from '../../hooks/useT'
import { smogWeights, type SmogFactorId, type SmogLevel, type SmogRisk } from '../../lib/smogRisk'

/* the smog risk level, a three step meter and the main reasons, with a "why" sheet */

const levelIcon: Record<SmogLevel, IconName> = {
  low: 'check',
  elevated: 'alert',
  high: 'particles',
}
const levelSteps: SmogLevel[] = ['low', 'elevated', 'high']

const factorIcon: Record<SmogFactorId, IconName> = {
  pm25: 'particles',
  boundaryLayer: 'layers',
  wind: 'wind',
  humidity: 'droplet',
  visibility: 'eye',
  rain: 'rain',
}

export function SmogLevelChip({
  level,
  size = 'md',
  withLabel = false,
}: {
  level: SmogLevel
  size?: 'sm' | 'md'
  withLabel?: boolean
}) {
  const t = useT()
  const strong = level === 'high'
  const label = t.smog.levels[level].label
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      } ${strong ? 'bg-[var(--ink)] text-[var(--surface-solid)]' : 'border border-line text-ink'}`}
    >
      <Icon name={levelIcon[level]} size={size === 'sm' ? 13 : 16} />
      {withLabel ? (
        t.smog.withLabel(label)
      ) : (
        <>
          <span aria-hidden="true">{label}</span>
          <span className="sr-only">{t.smog.withLabel(label)}</span>
        </>
      )}
    </span>
  )
}

export function SmogMeter({ level }: { level: SmogLevel }) {
  const index = levelSteps.indexOf(level)
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {levelSteps.map((step, i) => (
        <span
          key={step}
          className={`h-2 flex-1 rounded-full ${i <= index ? 'bg-[var(--ink)]' : 'bg-[var(--line)]'}`}
          style={{ opacity: i <= index ? 0.45 + i * 0.25 : 1 }}
        />
      ))}
    </div>
  )
}

const weightText = (id: SmogFactorId) => `${Math.round(smogWeights[id] * 100)}%`

/* every factor with its share of the score, used in the why sheet and the day sheet */
export function SmogFactorList({ risk }: { risk: SmogRisk }) {
  const t = useT()
  return (
    <>
      <ul className="space-y-3">
        {risk.factors.map((f) => (
          <li key={f.id} className="rounded-2xl border border-line p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Icon name={factorIcon[f.id]} size={17} />
                {t.smog.factors[f.id]}
                <span className="font-normal text-muted">({weightText(f.id)})</span>
              </span>
              <span className="text-end text-xs font-semibold text-muted">
                {!f.available ? t.smog.tagNoData : f.driving ? t.smog.tagDriving : t.smog.tagMinor}
              </span>
            </div>
            {f.available ? (
              <div
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--line)]"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-[var(--ink)]/70"
                  style={{ width: `${Math.round((f.score ?? 0) * 100)}%` }}
                />
              </div>
            ) : null}
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t.smog.detail(f.id, f.available, f.facts)}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-2">
        {risk.limitedData ? <InlineNote icon="alert">{t.smog.limitedData}</InlineNote> : null}
        <InlineNote>
          {t.today.smogDisclaimer} {t.smog.weightNote}
        </InlineNote>
      </div>
    </>
  )
}

export function SmogWhySheet({
  open,
  onClose,
  risk,
  dayLabel,
}: {
  open: boolean
  onClose: () => void
  risk: SmogRisk
  dayLabel: string
}) {
  const t = useT()
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.smog.whyTitle(t.smog.levels[risk.level].label)}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SmogLevelChip level={risk.level} />
        <span className="text-sm text-muted">
          {dayLabel} · {t.smog.score(Math.round(risk.score * 100))}
        </span>
      </div>
      <SmogFactorList risk={risk} />
    </BottomSheet>
  )
}

export function SmogRiskCard({ risk, dayLabel }: { risk: SmogRisk | null; dayLabel: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  if (!risk) {
    return (
      <Card labelledBy="smog-title">
        <CardTitle id="smog-title" icon="layers">
          {t.today.smogTitle}
        </CardTitle>
        <p className="text-sm text-muted">{t.today.smogNoData}</p>
      </Card>
    )
  }
  const drivers = risk.factors.filter((f) => f.driving).slice(0, 3)
  return (
    <Card labelledBy="smog-title">
      <CardTitle id="smog-title" icon="layers" action={<SmogLevelChip level={risk.level} />}>
        {t.today.smogTitle}
      </CardTitle>
      <SmogMeter level={risk.level} />
      <p className="mt-3 text-[0.95rem] font-medium">{t.smog.levels[risk.level].summary}</p>
      {drivers.length ? (
        <p className="mt-1 text-sm text-muted">
          {t.today.mainFactors(
            drivers
              .map((f) => t.smog.factors[f.id].toLocaleLowerCase(t.meta.locale))
              .join(t.common.listJoin),
          )}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <InlineNote>{t.today.smogDisclaimer}</InlineNote>
        <Button variant="outline" onClick={() => setOpen(true)} className="ms-auto">
          {t.today.why}
        </Button>
      </div>
      <SmogWhySheet open={open} onClose={() => setOpen(false)} risk={risk} dayLabel={dayLabel} />
    </Card>
  )
}
