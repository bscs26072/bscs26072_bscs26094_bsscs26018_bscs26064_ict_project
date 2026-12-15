import { en, type Strings } from '../i18n/en'
/*
  one place for all network calls.
  every request has a 10 second timeout and is retried up to 3 times with
  exponential backoff when the problem looks temporary (timeouts, network drops,
  server errors and rate limits). errors are sorted into kinds so the ui can tell
  the person what actually went wrong.
*/

export type ApiErrorKind =
  | 'offline'
  | 'timeout'
  | 'rate_limited'
  | 'api_down'
  | 'bad_request'
  | 'not_found'
  | 'unauthorized'
  | 'invalid_response'
  | 'no_coverage'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number
  readonly retryable: boolean
  readonly retryAfterMs?: number

  constructor(kind: ApiErrorKind, message: string, status?: number, retryAfterMs?: number) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.retryAfterMs = retryAfterMs
    this.retryable = kind === 'timeout' || kind === 'api_down' || kind === 'rate_limited'
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError
}

export interface FetchJsonOptions {
  timeoutMs?: number
  retries?: number
  headers?: Record<string, string>
  signal?: AbortSignal
  /* the next three are only replaced in tests */
  fetchImpl?: typeof fetch
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>
  isOnline?: () => boolean
}

export const defaultTimeoutMs = 10_000
export const defaultRetries = 3
const backoffBaseMs = 500
const maxRetryAfterMs = 10_000

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      },
      { once: true },
    )
  })
}

function defaultIsOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false
}

/* wait time before retry number n (0 based): 500 ms, 1 s, 2 s plus a little jitter */
export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  return backoffBaseMs * 2 ** attempt + Math.floor(random() * 250)
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

async function readErrorReason(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json()
    if (body && typeof body === 'object') {
      const record = body as Record<string, unknown>
      if (typeof record.reason === 'string') return record.reason
      if (typeof record.detail === 'string') return record.detail
      if (typeof record.message === 'string') return record.message
    }
  } catch {
    /* the error body was not json, that is fine */
  }
  return null
}

async function attempt(url: string, options: FetchJsonOptions): Promise<unknown> {
  const fetchImpl = options.fetchImpl ?? fetch
  const isOnline = options.isOnline ?? defaultIsOnline
  if (!isOnline()) {
    throw new ApiError('offline', 'You appear to be offline.')
  }

  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, options.timeoutMs ?? defaultTimeoutMs)
  const onOuterAbort = () => controller.abort()
  options.signal?.addEventListener('abort', onOuterAbort, { once: true })

  let response: Response
  try {
    response = await fetchImpl(url, {
      headers: { Accept: 'application/json', ...options.headers },
      signal: controller.signal,
    })
  } catch (error) {
    if (timedOut) throw new ApiError('timeout', 'The server took too long to answer.')
    if (options.signal?.aborted || isAbortError(error)) throw error
    if (!isOnline()) throw new ApiError('offline', 'You appear to be offline.')
    throw new ApiError('api_down', 'Could not reach the data service.')
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', onOuterAbort)
  }

  if (!response.ok) {
    const status = response.status
    if (status === 429) {
      const header = response.headers.get('Retry-After')
      const seconds = header === null ? Number.NaN : Number(header)
      const waitMs = Number.isFinite(seconds)
        ? Math.min(seconds * 1000, maxRetryAfterMs)
        : undefined
      throw new ApiError('rate_limited', 'Too many requests, please wait a moment.', status, waitMs)
    }
    if (status >= 500)
      throw new ApiError('api_down', 'The data service is having problems.', status)
    if (status === 401 || status === 403) {
      throw new ApiError('unauthorized', 'The data service rejected the request key.', status)
    }
    if (status === 404) throw new ApiError('not_found', 'The data was not found.', status)
    const reason = await readErrorReason(response)
    throw new ApiError('bad_request', reason ?? `The request was not accepted (${status}).`, status)
  }

  try {
    return await response.json()
  } catch {
    throw new ApiError('invalid_response', 'The data service sent a response we could not read.')
  }
}

export async function fetchJson(url: string, options: FetchJsonOptions = {}): Promise<unknown> {
  const retries = options.retries ?? defaultRetries
  const sleep = options.sleep ?? defaultSleep
  let lastError: unknown
  for (let attemptNo = 0; attemptNo <= retries; attemptNo++) {
    try {
      return await attempt(url, options)
    } catch (error) {
      lastError = error
      if (!isApiError(error) || !error.retryable || attemptNo === retries) throw error
      await sleep(error.retryAfterMs ?? backoffDelay(attemptNo), options.signal)
    }
  }
  throw lastError
}

/* plain words for each error kind, shown on error screens */
export function describeError(error: unknown, t: Strings = en): { title: string; message: string } {
  const kind = isApiError(error) ? error.kind : 'api_down'
  return t.errors[kind] ?? t.errors.api_down
}
