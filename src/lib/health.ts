import type { AqiCategoryId } from './aqi'
import { categoryById } from './aqi'
import { en, type Strings } from '../i18n/en'

/*
  general health guidance by aqi category and by the profile the person picks once
  in settings. the wording follows the cautious style of us epa and who public advice
  and never gives medical instructions. sensitive profiles get the advice of one
  category higher, because epa advises sensitive groups to act earlier.
  the n95 or kn95 mask advice starts above aqi 150 for everyone (as the brief asks),
  and is offered as an option to sensitive people from aqi 101.
  the texts themselves live in the language files (src/i18n), this file only decides
  which text applies.
*/

export type HealthProfile = 'general' | 'sensitive' | 'heartLung' | 'pregnant' | 'outdoor'

const profileIds: HealthProfile[] = ['general', 'sensitive', 'heartLung', 'pregnant', 'outdoor']

/* the profiles with their english names, the screens take the names from the chosen language */
export const healthProfiles: { id: HealthProfile; label: string; description: string }[] =
  profileIds.map((id) => ({ id, ...en.health.profiles[id] }))

export type AdviceTopic = 'mask' | 'windows' | 'exercise' | 'purifier' | 'commute'

export interface AdviceCard {
  topic: AdviceTopic
  title: string
  text: string
}

export interface HealthAdvice {
  headline: string
  cards: AdviceCard[]
  profileNote: string | null
  disclaimer: string
}

export const healthDisclaimer = en.health.disclaimer

function isSensitive(profile: HealthProfile): boolean {
  return profile !== 'general'
}

function maskText(categoryLevel: number, profile: HealthProfile, t: Strings): string {
  const childNote = profile === 'sensitive' ? t.health.mask.childNote : ''
  if (categoryLevel >= 3) return `${t.health.mask.strong}${childNote}`
  if (categoryLevel === 2) {
    return isSensitive(profile) ? `${t.health.mask.consider}${childNote}` : t.health.mask.notNeeded
  }
  return t.health.mask.none
}

export function getHealthAdvice(
  categoryId: AqiCategoryId,
  profile: HealthProfile,
  t: Strings = en,
): HealthAdvice {
  const category = categoryById(categoryId)
  const actual = category.level
  const effective = isSensitive(profile) && actual > 0 ? Math.min(5, actual + 1) : actual
  const titles = t.health.titles

  return {
    headline: t.aqi.categories[categoryId].summary,
    cards: [
      { topic: 'mask', title: titles.mask, text: maskText(actual, profile, t) },
      { topic: 'windows', title: titles.windows, text: t.health.windows[effective] },
      { topic: 'exercise', title: titles.exercise, text: t.health.exercise[effective] },
      { topic: 'purifier', title: titles.purifier, text: t.health.purifier[effective] },
      { topic: 'commute', title: titles.commute, text: t.health.commute[effective] },
    ],
    profileNote: t.health.notes[profile],
    disclaimer: t.health.disclaimer,
  }
}
