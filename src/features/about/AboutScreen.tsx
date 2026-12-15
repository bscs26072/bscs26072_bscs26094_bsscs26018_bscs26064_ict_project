import type { ReactNode } from 'react'
import { AqiIcon } from '../../components/AqiIcon'
import { Icon } from '../../components/Icon'
import { RichText } from '../../components/RichText'
import { Card, CardTitle } from '../../components/ui'
import { aqiCategories, pm25Breakpoints, whoPm25Guideline24h } from '../../lib/aqi'
import { smogThresholds, smogWeights } from '../../lib/smogRisk'
import { useNow } from '../../hooks/useNow'
import { useT } from '../../hooks/useT'
import { pkParts } from '../../lib/time'

/* where the numbers come from, how the smog estimate works, privacy and credits */

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  const t = useT()
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-semibold text-ink underline underline-offset-2"
    >
      {children}
      <Icon name="external" size={13} className="ms-0.5 inline-block align-[-1px]" />
      <span className="sr-only">{t.common.opensInNewTab}</span>
    </a>
  )
}

const pct = (value: number) => `${Math.round(value * 100)}%`

export default function AboutScreen({ onBack }: { onBack: () => void }) {
  const t = useT()
  const now = useNow(60 * 60 * 1000)
  const year = pkParts(now).year
  const th = smogThresholds
  const a = t.about

  const methods = [
    a.methodPm25(pct(smogWeights.pm25), th.pm25Clean, th.pm25Severe),
    a.methodBoundaryLayer(pct(smogWeights.boundaryLayer), th.boundaryLayerLowM),
    a.methodWind(pct(smogWeights.wind), th.windCalmKmh),
    a.methodHumidity(pct(smogWeights.humidity), th.humidityHighPct),
    a.methodVisibility(pct(smogWeights.visibility), th.visibilityLowM / 1000),
    a.methodRain(pct(smogWeights.rain), th.rainNoneMm, th.rainWashMm),
  ]

  return (
    <div className="space-y-4">
      <div className="pt-1">
        <button
          type="button"
          onClick={onBack}
          className="-ms-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold text-ink hover:bg-accent-soft"
        >
          {/* a back arrow: points left, or right in the right to left layout */}
          <Icon name="chevronRight" size={18} className="-scale-x-100 rtl:scale-x-100" />
          {a.back}
        </button>
        <h1 className="mt-1 text-[1.75rem] leading-tight font-bold tracking-tight">{a.title}</h1>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <Card labelledBy="sources-title">
            <CardTitle id="sources-title" icon="layers">
              {a.sourcesTitle}
            </CardTitle>
            <div className="space-y-3 text-sm leading-relaxed">
              <p>
                <span className="font-semibold">{a.modelLead}</span>{' '}
                <RichText
                  text={a.modelText}
                  parts={{
                    link: (
                      <ExternalLink href="https://open-meteo.com/en/docs/air-quality-api">
                        {a.modelLink}
                      </ExternalLink>
                    ),
                  }}
                />
              </p>
              <p>
                <span className="font-semibold">{a.weatherLead}</span>{' '}
                <RichText
                  text={a.weatherText}
                  parts={{
                    link: (
                      <ExternalLink href="https://open-meteo.com/en/docs">
                        {a.weatherLink}
                      </ExternalLink>
                    ),
                  }}
                />
              </p>
              <p>
                <span className="font-semibold">{a.sensorLead}</span>{' '}
                <RichText
                  text={a.sensorText}
                  parts={{
                    link: <ExternalLink href="https://openaq.org/">{a.sensorLink}</ExternalLink>,
                  }}
                />
              </p>
            </div>
          </Card>

          <Card labelledBy="differ-title">
            <CardTitle id="differ-title" icon="sensor">
              {a.differTitle}
            </CardTitle>
            <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed">
              {a.differPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm leading-relaxed">{a.differSummary}</p>
          </Card>

          <Card labelledBy="scale-title">
            <CardTitle id="scale-title" icon="forecast">
              {a.scaleTitle}
            </CardTitle>
            <p className="mb-3 text-sm leading-relaxed">{a.scaleIntro}</p>
            {/* the ranges may wrap onto two lines, so the table fits a 320 px screen */}
            <table className="w-full text-start text-sm">
              <caption className="sr-only">{a.tableCaption}</caption>
              <thead>
                <tr className="text-xs text-muted">
                  <th scope="col" className="pb-2 text-start font-medium">
                    {a.columnCategory}
                  </th>
                  <th scope="col" className="pb-2 text-start font-medium">
                    {a.columnAqi}
                  </th>
                  <th scope="col" className="pb-2 text-start font-medium">
                    {a.columnPm25}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {aqiCategories.map((c, i) => {
                  const bp = pm25Breakpoints[i]
                  return (
                    <tr key={c.id}>
                      <th scope="row" className="py-2 pe-2 text-start font-medium">
                        <span className="flex items-center gap-2">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                            style={{ backgroundColor: c.color, color: c.onColor }}
                          >
                            <AqiIcon category={c.id} size={16} />
                          </span>
                          {t.aqi.categories[c.id].label}
                        </span>
                      </th>
                      <td className="num py-2 pe-2">
                        {c.max == null ? a.rangeToOpen(c.min, 500) : a.range(c.min, c.max)}
                      </td>
                      <td className="num py-2">
                        {i === aqiCategories.length - 1
                          ? a.rangeOpen(bp.cLow)
                          : a.range(i === 0 ? 0 : bp.cLow, bp.cHigh)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              {a.scaleNote(whoPm25Guideline24h)}
            </p>
          </Card>
        </div>

        <div className="space-y-4">
          <Card labelledBy="method-title">
            <CardTitle id="method-title" icon="particles">
              {a.methodTitle}
            </CardTitle>
            <p className="mb-3 text-sm leading-relaxed">{a.methodIntro}</p>
            <ul className="space-y-2 text-sm leading-relaxed">
              {methods.map((m) => (
                <li key={m.lead}>
                  <span className="font-semibold">{m.lead}</span> {m.text}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm leading-relaxed">
              {a.methodLevels(th.elevatedFrom, th.highFrom, th.pm25AlreadySmog)}
            </p>
            <p className="mt-3 rounded-2xl bg-accent-soft p-3 text-sm leading-relaxed">
              {a.methodWarning}
            </p>
          </Card>

          <Card labelledBy="privacy-title">
            <CardTitle id="privacy-title" icon="eye">
              {a.privacyTitle}
            </CardTitle>
            <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed">
              {a.privacyPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </Card>

          <Card labelledBy="credits-title">
            <CardTitle id="credits-title" icon="info">
              {a.creditsTitle}
            </CardTitle>
            <ul className="space-y-2 text-sm leading-relaxed">
              <li>
                <RichText
                  text={a.creditOpenMeteo}
                  parts={{
                    openMeteo: (
                      <ExternalLink href="https://open-meteo.com/">Open-Meteo.com</ExternalLink>
                    ),
                    licence: (
                      <ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
                        CC BY 4.0
                      </ExternalLink>
                    ),
                  }}
                />
              </li>
              <li>
                {/* copernicus asks for this exact statement, so it stays in english */}
                {a.copernicusIntro ? <>{a.copernicusIntro} </> : null}
                <span lang="en" dir="ltr" className="block">
                  {a.creditCopernicus(year)}
                </span>
              </li>
              <li>
                <RichText
                  text={a.creditOpenAq}
                  parts={{ openAq: <ExternalLink href="https://openaq.org/">OpenAQ</ExternalLink> }}
                />
              </li>
              <li>{a.creditFonts}</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}
