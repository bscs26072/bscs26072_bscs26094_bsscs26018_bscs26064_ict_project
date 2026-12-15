import { getStrings, type Strings } from '../i18n'
import { useAppState } from './appState'

/* the interface text in the language chosen in settings */
export function useT(): Strings {
  return getStrings(useAppState().settings.lang)
}
