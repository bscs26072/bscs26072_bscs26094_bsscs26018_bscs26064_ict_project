/*
  the forwarding step for openaq (ground sensor readings).

  why it exists:
  1. openaq does not accept requests that browsers make from other websites (cors),
     so the page can not call api.openaq.org itself.
  2. the openaq api key must stay secret. it is read here, on the server, from the
     OPENAQ_API_KEY setting and added to the request, so it never reaches the browser.

  the page asks /openaq/v3/... on its own address. on vercel this file answers it
  (every file in the api folder is a vercel function, see the rewrite in vercel.json).
  the same handler is used by the vite dev and preview server (vite.config.ts) and by
  netlify (netlify/functions/openaq.mts), so all three behave the same way.

  it only forwards the two get requests the app needs:
  /v3/locations with coordinates, radius, parameters_id and limit
  /v3/locations/{id}/latest
  everything else gets 404, so the key can not be used for anything else.

  this file does not import other project files on purpose, because vercel runs it
  on its own.
*/

const upstream = 'https://api.openaq.org'
const upstreamTimeoutMs = 9000
const locationsPath = /^\/v3\/locations$/
const latestPath = /^\/v3\/locations\/\d{1,12}\/latest$/

/* the query values the app sends, each checked against a strict pattern */
const locationParams: Record<string, RegExp> = {
  coordinates: /^-?\d{1,2}(\.\d{1,6})?,-?\d{1,3}(\.\d{1,6})?$/,
  radius: /^\d{1,5}$/,
  parameters_id: /^\d{1,4}$/,
  limit: /^\d{1,3}$/,
}

function jsonResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  })
}

/* the openaq address for an allowed request, or null for anything else */
export function openAqTarget(requestUrl: string): string | null {
  const url = new URL(requestUrl)
  /* after the vercel rewrite the rest of the path can arrive as ?path=v3/... */
  const rewrittenPath = url.searchParams.get('path')
  let path: string | null = null
  if (url.pathname.startsWith('/openaq/')) path = url.pathname.slice('/openaq'.length)
  else if (rewrittenPath != null) path = `/${rewrittenPath.replace(/^\/+/, '')}`
  if (!path) return null

  if (latestPath.test(path)) return `${upstream}${path}`
  if (!locationsPath.test(path)) return null

  const params = new URLSearchParams()
  for (const [name, pattern] of Object.entries(locationParams)) {
    const value = url.searchParams.get(name)
    if (value == null) continue
    if (!pattern.test(value)) return null
    params.set(name, value)
  }
  if (!params.has('coordinates')) return null
  return `${upstream}${path}?${params.toString()}`
}

export async function handleOpenAqRequest(
  request: Request,
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonResponse(405, { error: 'method_not_allowed' }, { Allow: 'GET' })
  }
  const target = openAqTarget(request.url)
  if (!target) return jsonResponse(404, { error: 'not_found' })

  const key = apiKey?.trim()
  if (!key) {
    return jsonResponse(401, {
      error: 'missing_key',
      message: 'OPENAQ_API_KEY is not set on the server.',
    })
  }

  let answer: Response
  try {
    answer = await fetchImpl(target, {
      headers: { 'X-API-Key': key, Accept: 'application/json' },
      signal: AbortSignal.timeout(upstreamTimeoutMs),
    })
  } catch {
    return jsonResponse(502, { error: 'upstream_unreachable' })
  }

  const headers: Record<string, string> = {
    'Content-Type': answer.headers.get('content-type') ?? 'application/json',
    'Cache-Control': 'no-store',
  }
  if (answer.ok) {
    /* the host may keep a copy for a while, which saves openaq requests */
    const seconds = latestPath.test(new URL(target).pathname) ? 300 : 3600
    headers['Cache-Control'] = `public, max-age=0, s-maxage=${seconds}`
    headers['CDN-Cache-Control'] = `public, max-age=${seconds}`
  }
  const retryAfter = answer.headers.get('retry-after')
  if (retryAfter) headers['Retry-After'] = retryAfter
  return new Response(await answer.text(), { status: answer.status, headers })
}

/* the vercel function */
export default {
  fetch(request: Request): Promise<Response> {
    return handleOpenAqRequest(request, process.env.OPENAQ_API_KEY)
  },
}
