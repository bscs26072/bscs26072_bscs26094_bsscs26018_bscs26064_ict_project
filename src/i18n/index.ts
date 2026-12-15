import { en, type Strings } from './en'
import { ur } from './ur'

/*
  the two interface languages. english is the default. urdu switches the whole page
  to right to left (see AppStateProvider and index.html).
*/

export type Lang = 'en' | 'ur'

export const languages: readonly { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'ur', name: 'اردو' },
]

const dictionaries: Record<Lang, Strings> = { en, ur }

export function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'ur'
}

export function getStrings(lang: Lang | null | undefined): Strings {
  return (lang && dictionaries[lang]) || en
}

export { en }
export type { Strings }
