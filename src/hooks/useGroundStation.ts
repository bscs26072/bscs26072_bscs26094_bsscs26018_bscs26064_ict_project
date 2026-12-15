import { cacheKey } from '../api/cache'
import { requestNearestPm25, type GroundReading } from '../api/openaq'
import { useSwr } from './useSwr'

export type GroundState =
  | { status: 'no-key' }
  | { status: 'loading' }
  | { status: 'none' }
  | { status: 'error' }
  | { status: 'ready'; reading: GroundReading }

/*
  the nearest ground sensor reading. the openaq key lives only on the server side, in
  the forwarding step (api/openaq.ts). the build only learns whether a key is set
  (__OPENAQ_ENABLED__), so without one no request is made at all. if the server still
  answers 401 (for example a wrong key), this hook also reports no-key. without a key,
  or when no station within 25 km has a recent pm2.5 value, the card says so in one
  line. nothing is ever made up.
*/
export function useGroundStation(lat: number | null, lon: number | null): GroundState {
  const { data, isLoading, error } = useSwr<GroundReading | { none: true }>(
    __OPENAQ_ENABLED__ && lat != null && lon != null ? cacheKey('openaq', lat, lon) : null,
    async (signal) => {
      const reading = await requestNearestPm25({ lat: lat as number, lon: lon as number }, signal)
      return reading ?? { none: true }
    },
  )
  if (!__OPENAQ_ENABLED__) return { status: 'no-key' }
  if (data && 'pm25' in data) return { status: 'ready', reading: data }
  if (data) return { status: 'none' }
  if (isLoading) return { status: 'loading' }
  if (error?.kind === 'unauthorized') return { status: 'no-key' }
  if (error) return { status: 'error' }
  return { status: 'none' }
}
