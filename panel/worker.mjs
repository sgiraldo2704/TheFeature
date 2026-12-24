import { createHash, timingSafeEqual } from 'node:crypto'

function protect(response) {
  const result = new Response(response.body, response)
  result.headers.set('Cache-Control', 'no-store')
  result.headers.set('X-Robots-Tag', 'noindex')
  result.headers.set('X-Content-Type-Options', 'nosniff')
  result.headers.set('Content-Security-Policy', "frame-ancestors 'none'")
  result.headers.set('Referrer-Policy', 'no-referrer')
  return result
}

function deny(status) {
  const headers = status === 401
    ? { 'WWW-Authenticate': 'Basic realm="Panel", charset="UTF-8"' }
    : {}
  return protect(new Response(null, { status, headers }))
}

function digest(value, encoding) {
  return createHash('sha256').update(value, encoding).digest()
}

function matches(header, secret) {
  const token = /^Basic +([A-Za-z0-9+/]+={0,2})$/i.exec(header ?? '')
  if (!token) return false
  let bytes
  try {
    bytes = atob(token[1])
  } catch {
    return false
  }
  const separator = bytes.indexOf(':')
  if (separator < 0) return false
  // atob returns raw bytes. Hash both inputs to compare fixed-size buffers.
  return timingSafeEqual(digest(bytes.slice(separator + 1), 'latin1'), digest(secret, 'utf8'))
}

export default {
  async fetch(request, env) {
    const secret = env.PANEL_CLAVE
    if (typeof secret !== 'string' || [...secret].length < 12) return deny(503)

    try {
      const auth = request.headers.get('Authorization')
      if (!matches(auth, secret)) {
        if (!auth) return deny(401)
        const key = request.headers.get('CF-Connecting-IP')
        if (!key) return deny(503)
        const { success } = await env.FAILED_AUTH.limit({ key })
        if (typeof success !== 'boolean') return deny(503)
        return deny(success ? 401 : 429)
      }
      return protect(await env.ASSETS.fetch(request))
    } catch {
      return deny(503)
    }
  },
}
