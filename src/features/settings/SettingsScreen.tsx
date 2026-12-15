import { useState } from 'react'
import { clearAllCaches } from '../../api/cache'
import { Icon } from '../../components/Icon'
import { Button, Card, CardTitle, InlineNote, Segmented, Switch } from '../../components/ui'
import { useAppState, type ThemeSetting } from '../../hooks/appState'
import { useToast } from '../../hooks/toast'
import { clearSwrMemory } from '../../hooks/useSwr'
import { useT } from '../../hooks/useT'
import { languages, type Lang } from '../../i18n'
import {
  notificationsSupported,
  requestNotificationPermission,
  type BackgroundStatus,
} from '../../lib/alerts'
import { alertThresholds } from '../../lib/alertsCore'
import { categoryFor } from '../../lib/aqi'
import { healthProfiles } from '../../lib/health'
import type { TempUnit, WindUnit } from '../../lib/units'

/* language, theme, health profile, units, alerts and stored data */

export default function SettingsScreen({
  backgroundStatus,
  onRefreshData,
  onOpenAbout,
}: {
  backgroundStatus: BackgroundStatus
  onRefreshData: () => void
  onOpenAbout: () => void
}) {
  const t = useT()
  const { settings, updateSettings, place } = useAppState()
  const toast = useToast()
  const [alertMessage, setAlertMessage] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const placeName = place.kind === 'gps' ? t.settings.yourLocation : null

  const toggleAlerts = async (on: boolean) => {
    setAlertMessage(null)
    if (!on) {
      updateSettings({ alertsEnabled: false })
      return
    }
    if (!notificationsSupported()) {
      setAlertMessage(t.settings.noNotifications)
      return
    }
    const permission = await requestNotificationPermission()
    if (permission === 'granted') {
      updateSettings({ alertsEnabled: true })
    } else {
      setAlertMessage(t.settings.blocked)
    }
  }

  const clearData = async () => {
    await clearAllCaches()
    clearSwrMemory()
    setConfirmClear(false)
    toast(t.settings.cleared)
    onRefreshData()
  }

  return (
    <div className="space-y-4">
      <h1 className="pt-1 text-[1.75rem] leading-tight font-bold tracking-tight">
        {t.settings.title}
      </h1>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Card labelledBy="theme-title">
            <CardTitle id="theme-title" icon="today">
              {t.settings.appearance}
            </CardTitle>
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-sm font-medium">{t.settings.language}</p>
                <Segmented<Lang>
                  label={t.settings.language}
                  value={settings.lang}
                  onChange={(lang) => updateSettings({ lang })}
                  options={languages.map((l) => ({ value: l.id, label: l.name, lang: l.id }))}
                />
              </div>
              <div>
                <p className="mb-1.5 text-sm font-medium">{t.settings.theme}</p>
                <Segmented<ThemeSetting>
                  label={t.settings.theme}
                  value={settings.theme}
                  onChange={(theme) => updateSettings({ theme })}
                  options={[
                    { value: 'system', label: t.settings.themeSystem },
                    { value: 'light', label: t.settings.themeLight },
                    { value: 'dark', label: t.settings.themeDark },
                  ]}
                />
              </div>
            </div>
          </Card>

          <Card labelledBy="profile-title">
            <CardTitle id="profile-title" icon="info">
              {t.settings.healthFor}
            </CardTitle>
            <div role="radiogroup" aria-labelledby="profile-title" className="space-y-1">
              {healthProfiles.map((profile) => {
                const active = profile.id === settings.profile
                const text = t.health.profiles[profile.id]
                return (
                  <button
                    key={profile.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => updateSettings({ profile: profile.id })}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 text-start transition-colors duration-200 ${
                      active ? 'bg-accent-soft' : 'hover:bg-accent-soft'
                    }`}
                  >
                    <span>
                      <span className="block text-sm font-medium">{text.label}</span>
                      <span className="block text-xs text-muted">{text.description}</span>
                    </span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        active ? 'border-accent bg-accent text-accent-ink' : 'border-line'
                      }`}
                      aria-hidden="true"
                    >
                      {active ? <Icon name="check" size={12} /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="mt-3">
              <InlineNote>{t.settings.healthNote}</InlineNote>
            </div>
          </Card>

          <Card labelledBy="units-title">
            <CardTitle id="units-title" icon="thermometer">
              {t.settings.units}
            </CardTitle>
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-sm font-medium" id="temp-label">
                  {t.settings.temperature}
                </p>
                <Segmented<TempUnit>
                  label={t.settings.temperatureUnit}
                  value={settings.tempUnit}
                  onChange={(tempUnit) => updateSettings({ tempUnit })}
                  options={[
                    { value: 'c', label: '°C' },
                    { value: 'f', label: '°F' },
                  ]}
                />
              </div>
              <div>
                <p className="mb-1.5 text-sm font-medium">{t.settings.windSpeed}</p>
                <Segmented<WindUnit>
                  label={t.settings.windUnit}
                  value={settings.windUnit}
                  onChange={(windUnit) => updateSettings({ windUnit })}
                  options={[
                    { value: 'kmh', label: 'km/h' },
                    { value: 'ms', label: 'm/s' },
                    { value: 'mph', label: 'mph' },
                  ]}
                />
              </div>
              <p className="text-xs text-muted">{t.settings.unitsNote}</p>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card labelledBy="alerts-title">
            <CardTitle id="alerts-title" icon="bell">
              {t.settings.alerts}
            </CardTitle>
            <Switch
              checked={settings.alertsEnabled}
              onChange={(on) => void toggleAlerts(on)}
              label={t.settings.alertSwitch}
              description={t.settings.alertFor(placeName)}
            />
            {alertMessage ? (
              <p role="alert" className="mt-2 text-sm">
                {alertMessage}
              </p>
            ) : null}
            <div className="mt-4">
              <p className="mb-1.5 text-sm font-medium">{t.settings.threshold}</p>
              <Segmented<string>
                label={t.settings.thresholdLabel}
                value={String(settings.alertThreshold)}
                onChange={(value) => updateSettings({ alertThreshold: Number(value) })}
                options={alertThresholds.map((n) => ({ value: String(n), label: String(n) }))}
              />
              <p className="mt-1.5 text-xs text-muted">
                {t.settings.thresholdMeans(
                  settings.alertThreshold,
                  t.aqi.categories[categoryFor(settings.alertThreshold + 1).id].label,
                )}
              </p>
            </div>
            <div className="mt-4 space-y-2">
              {settings.alertsEnabled ? (
                <InlineNote icon="clock">{t.settings.background[backgroundStatus]}</InlineNote>
              ) : null}
              <InlineNote>{t.settings.alertsNote}</InlineNote>
            </div>
          </Card>

          <Card labelledBy="data-title">
            <CardTitle id="data-title" icon="layers">
              {t.settings.data}
            </CardTitle>
            <p className="text-sm text-muted">{t.settings.dataNote}</p>
            <div className="mt-3">
              {confirmClear ? (
                <div className="space-y-2 rounded-2xl border border-line p-3">
                  <p className="text-sm font-medium">{t.settings.clearConfirm}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => void clearData()}>{t.settings.clear}</Button>
                    <Button variant="ghost" onClick={() => setConfirmClear(false)}>
                      {t.settings.cancel}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button variant="outline" onClick={() => setConfirmClear(true)}>
                  {t.settings.clearCached}
                </Button>
              )}
            </div>
          </Card>

          <Card>
            <button
              type="button"
              onClick={onOpenAbout}
              className="flex min-h-12 w-full items-center justify-between gap-3 text-start"
            >
              <span className="flex items-center gap-3">
                <Icon name="info" size={20} className="text-muted" />
                <span>
                  <span className="block font-semibold">{t.settings.aboutRow}</span>
                  <span className="block text-sm text-muted">{t.settings.aboutRowSub}</span>
                </span>
              </span>
              <Icon name="chevronRight" size={20} className="text-muted rtl:-scale-x-100" />
            </button>
          </Card>
        </div>
      </div>
    </div>
  )
}
