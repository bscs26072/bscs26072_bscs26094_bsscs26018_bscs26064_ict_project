import { describe, expect, it } from 'vitest'
import { ApiError, backoffDelay, describeError, fetchJson } from './http'

/* a fake fetch that answers from a list, and records how often it was called */
function fakeFetch(responses: (() => Response | Promise<Response>)[]) {
  let calls = 0
  const impl = (async () => {
    const next = responses[Math.min(calls, responses.length - 1)]
    calls++
    return next()
  }) as typeof fetch
  return { impl, calls: () => calls }
}

const json =
  (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    })

function noSleep() {
  const waits: number[] = []
  return { sleep: async (ms: number) => void waits.push(ms), waits }
}

const online = () => true

async function errorOf(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('expected the request to fail')
}

describe('fetchJson', () => {
  it('returns the parsed body', async () => {
    const fetch = fakeFetch([json({ ok: 1 })])
    await expect(
      fetchJson('https://x.test', { fetchImpl: fetch.impl, isOnline: online }),
    ).resolves.toEqual({ ok: 1 })
  })

  it('retries server errors with exponential backoff, then succeeds', async () => {
    const fetch = fakeFetch([json({}, 503), json({}, 502), json({ ok: 2 })])
    const { sleep, waits } = noSleep()
    const result = await fetchJson('https://x.test', {
      fetchImpl: fetch.impl,
      sleep,
      isOnline: online,
    })
    expect(result).toEqual({ ok: 2 })
    expect(fetch.calls()).toBe(3)
    expect(waits).toHaveLength(2)
    expect(waits[0]).toBeGreaterThanOrEqual(500)
    expect(waits[1]).toBeGreaterThanOrEqual(1000)
  })

  it('gives up after 3 retries and reports the API as down', async () => {
    const fetch = fakeFetch([json({}, 500)])
    const { sleep } = noSleep()
    const error = await errorOf(
      fetchJson('https://x.test', { fetchImpl: fetch.impl, sleep, isOnline: online }),
    )
    expect(error.kind).toBe('api_down')
    expect(fetch.calls()).toBe(4)
  })

  it('does not retry a bad request and keeps the reason from the API', async () => {
    const fetch = fakeFetch([
      json({ error: true, reason: 'Latitude must be in range of -90 to 90°.' }, 400),
    ])
    const error = await errorOf(
      fetchJson('https://x.test', { fetchImpl: fetch.impl, isOnline: online }),
    )
    expect(error.kind).toBe('bad_request')
    expect(error.message).toMatch(/Latitude/)
    expect(fetch.calls()).toBe(1)
  })

  it('waits as long as Retry-After says when rate limited', async () => {
    const fetch = fakeFetch([json({}, 429, { 'Retry-After': '2' }), json({ ok: 3 })])
    const { sleep, waits } = noSleep()
    await fetchJson('https://x.test', { fetchImpl: fetch.impl, sleep, isOnline: online })
    expect(waits).toEqual([2000])
  })

  it('reports rate limiting when it does not stop', async () => {
    const fetch = fakeFetch([json({}, 429)])
    const { sleep } = noSleep()
    const error = await errorOf(
      fetchJson('https://x.test', { fetchImpl: fetch.impl, sleep, isOnline: online }),
    )
    expect(error.kind).toBe('rate_limited')
  })

  it('times out a request that hangs', async () => {
    const hanging = ((_url: string, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        )
      })) as typeof fetch
    const { sleep } = noSleep()
    const error = await errorOf(
      fetchJson('https://x.test', {
        fetchImpl: hanging,
        sleep,
        isOnline: online,
        timeoutMs: 20,
        retries: 1,
      }),
    )
    expect(error.kind).toBe('timeout')
  })

  it('says offline without calling the network', async () => {
    const fetch = fakeFetch([json({ ok: 1 })])
    const error = await errorOf(
      fetchJson('https://x.test', { fetchImpl: fetch.impl, isOnline: () => false }),
    )
    expect(error.kind).toBe('offline')
    expect(fetch.calls()).toBe(0)
  })

  it('reports an unreadable body', async () => {
    const fetch = fakeFetch([() => new Response('<html>not json</html>', { status: 200 })])
    const error = await errorOf(
      fetchJson('https://x.test', { fetchImpl: fetch.impl, isOnline: online }),
    )
    expect(error.kind).toBe('invalid_response')
  })

  it('maps a missing key to unauthorized', async () => {
    const fetch = fakeFetch([json({ message: 'Unauthorized' }, 401)])
    const error = await errorOf(
      fetchJson('https://x.test', { fetchImpl: fetch.impl, isOnline: online }),
    )
    expect(error.kind).toBe('unauthorized')
  })
})

describe('error helpers', () => {
  it('grows the backoff delay', () => {
    const noJitter = () => 0
    expect([0, 1, 2].map((n) => backoffDelay(n, noJitter))).toEqual([500, 1000, 2000])
  })

  it('has friendly words for every kind of error', () => {
    expect(describeError(new ApiError('offline', 'x')).title).toBe('You are offline')
    expect(describeError(new ApiError('rate_limited', 'x')).title).toBe('Too many requests')
    expect(describeError(new ApiError('not_found', 'x')).title).toBe('Location not found')
    expect(describeError(new Error('boom')).title).toBe('The data service is down')
  })
})
