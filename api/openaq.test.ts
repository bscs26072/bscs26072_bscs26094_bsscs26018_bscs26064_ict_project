import { describe, expect, it } from 'vitest'
import { buildLatestUrl, buildLocationsUrl } from '../src/api/openaq'
import { handleOpenAqRequest, openAqTarget } from './openaq'

/*
  tests for the server side forwarding step. the fake openaq records what it was
  asked, so the tests can check the key is added on the server and never sent back.
*/

const key = 'test-secret-key-123'
const site = 'https://saaf-hawa.example'

function fakeUpstream(
  status = 200,
  body: unknown = { results: [] },
  headers: Record<string, string> = {},
) {
  const calls: { url: string; key: string | null }[] = []
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), key: new Headers(init?.headers).get('X-API-Key') })
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    })
  }) as typeof fetch
  return { fetchImpl, calls }
}

const get = (path: string, method = 'GET') => new Request(`${site}${path}`, { method })

describe('openAqTarget', () => {
  it('turns the app requests into the two allowed openaq addresses', () => {
    const locations = buildLocationsUrl({ lat: 31.5204, lon: 74.3587 })
    expect(openAqTarget(`${site}${locations}`)).toBe(
      'https://api.openaq.org/v3/locations?coordinates=31.5204%2C74.3587&radius=25000&parameters_id=2&limit=20',
    )
    expect(openAqTarget(`${site}${buildLatestUrl(8118)}`)).toBe(
      'https://api.openaq.org/v3/locations/8118/latest',
    )
  })

  it('understands the form vercel uses after its rewrite', () => {
    expect(openAqTarget(`${site}/api/openaq?path=v3/locations/42/latest`)).toBe(
      'https://api.openaq.org/v3/locations/42/latest',
    )
    expect(
      openAqTarget(`${site}/api/openaq?path=v3/locations&coordinates=24.8607,67.0011&radius=25000`),
    ).toBe('https://api.openaq.org/v3/locations?coordinates=24.8607%2C67.0011&radius=25000')
  })

  it('drops query values the app never sends', () => {
    expect(
      openAqTarget(`${site}/openaq/v3/locations?coordinates=31.5,74.3&api_key=x&foo=bar`),
    ).toBe('https://api.openaq.org/v3/locations?coordinates=31.5%2C74.3')
  })

  it('refuses everything else', () => {
    for (const path of [
      '/openaq/v3/sensors/1',
      '/openaq/v2/locations?coordinates=31.5,74.3',
      '/openaq/v3/locations/abc/latest',
      '/openaq/v3/locations',
      '/openaq/v3/locations?coordinates=lahore',
      '/openaq/v3/locations?coordinates=31.5,74.3&radius=-1',
      '/somewhere/else',
    ]) {
      expect(openAqTarget(`${site}${path}`)).toBeNull()
    }
  })
})

describe('handleOpenAqRequest', () => {
  it('adds the key on the server side and passes the answer on', async () => {
    const upstream = fakeUpstream(200, { results: [{ id: 1 }] })
    const response = await handleOpenAqRequest(
      get(buildLocationsUrl({ lat: 31.5204, lon: 74.3587 })),
      key,
      upstream.fetchImpl,
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ results: [{ id: 1 }] })
    expect(upstream.calls).toHaveLength(1)
    expect(upstream.calls[0].key).toBe(key)
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=0, s-maxage=3600')
  })

  it('never sends the key back to the browser', async () => {
    const upstream = fakeUpstream(200, { results: [] })
    const response = await handleOpenAqRequest(get(buildLatestUrl(5)), key, upstream.fetchImpl)
    const everything = JSON.stringify([...response.headers]) + (await response.text())
    expect(everything).not.toContain(key)
  })

  it('answers 401 without calling openaq when no key is set', async () => {
    const upstream = fakeUpstream()
    for (const missing of [undefined, '', '   ']) {
      const response = await handleOpenAqRequest(
        get(buildLatestUrl(5)),
        missing,
        upstream.fetchImpl,
      )
      expect(response.status).toBe(401)
      expect(await response.json()).toMatchObject({ error: 'missing_key' })
    }
    expect(upstream.calls).toHaveLength(0)
  })

  it('refuses other paths and methods without calling openaq', async () => {
    const upstream = fakeUpstream()
    expect(
      (await handleOpenAqRequest(get('/openaq/v3/sensors/1'), key, upstream.fetchImpl)).status,
    ).toBe(404)
    const post = await handleOpenAqRequest(get(buildLatestUrl(5), 'POST'), key, upstream.fetchImpl)
    expect(post.status).toBe(405)
    expect(upstream.calls).toHaveLength(0)
  })

  it('passes openaq errors on without caching them, with Retry-After', async () => {
    const upstream = fakeUpstream(429, { message: 'Too many requests' }, { 'Retry-After': '30' })
    const response = await handleOpenAqRequest(get(buildLatestUrl(5)), key, upstream.fetchImpl)
    expect(response.status).toBe(429)
    expect(response.headers.get('Retry-After')).toBe('30')
    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })

  it('answers 502 when openaq can not be reached', async () => {
    const failing = (async () => {
      throw new TypeError('fetch failed')
    }) as typeof fetch
    const response = await handleOpenAqRequest(get(buildLatestUrl(5)), key, failing)
    expect(response.status).toBe(502)
  })
})
