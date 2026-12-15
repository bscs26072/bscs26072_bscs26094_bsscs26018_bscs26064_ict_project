import { en, type Strings } from '../i18n/en'
import { categoryFor, displayAqi, whoMultiple, type PollutantId } from './aqi'
import type { SmogLevel } from './smogRisk'
import { formatPkTime } from './time'

/* the text used by the share button, kept short so it reads well in chat apps */
export function buildShareText(
  input: {
    placeName: string
    aqi: number | null
    pm25: number | null
    pm25Avg24h: number | null
    dominant: PollutantId | null
    smogLevel: SmogLevel | null
    updatedAt: number | null
    url: string
  },
  t: Strings = en,
): string {
  const lines: string[] = []
  if (input.aqi != null) {
    const category = t.aqi.categories[categoryFor(input.aqi).id]
    lines.push(t.share.inPlace(input.placeName, displayAqi(input.aqi), category.label))
    lines.push(category.summary)
  } else {
    lines.push(t.share.noReading(input.placeName))
  }
  if (input.pm25 != null) {
    const multiple = whoMultiple(input.pm25Avg24h ?? input.pm25)
    lines.push(
      t.share.pm25(
        Math.round(input.pm25),
        multiple != null && multiple > 1 ? multiple.toFixed(1) : null,
      ),
    )
  }
  if (input.dominant && input.dominant !== 'pm25') {
    lines.push(t.share.mainPollutant(t.aqi.pollutants[input.dominant].label))
  }
  if (input.smogLevel) lines.push(t.share.smog(t.smog.levels[input.smogLevel].label))
  if (input.updatedAt) lines.push(t.share.updated(formatPkTime(input.updatedAt)))
  lines.push(t.share.link(input.url))
  return lines.join('\n')
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

/* uses the phone share sheet when there is one, otherwise copies the text */
export async function shareText(title: string, text: string): Promise<ShareResult> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      /* fall through to the clipboard */
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}
