import test from 'node:test'
import assert from 'node:assert/strict'
import worker from './worker.mjs'

const secret = 'contraseña:123'
const ip = '192.0.2.1'
const basic = value => 'Basic ' + Buffer.from(value).toString('base64')

function fixture() {
  const assets = []
  const attempts = []
  const env = {
    PANEL_CLAVE: secret,
    FAILED_AUTH: { limit({ key }) {
      attempts.push(key)
      return { success: true }
    } },
    ASSETS: { fetch(request) {
      assets.push(request.url)
      return new Response('private', { headers: { 'Cache-Control': 'public' } })
    } },
  }
  async function send(auth, path = '/', method = 'GET') {
    const headers = { 'CF-Connecting-IP': ip }
    if (auth) headers.Authorization = auth
    const request = new Request('https://panel.example' + path, { headers, method })
    const response = await worker.fetch(request, env)
    for (const [name, value] of Object.entries({
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "frame-ancestors 'none'",
      'Referrer-Policy': 'no-referrer',
    })) assert.equal(response.headers.get(name), value)
    if (response.status === 401) assert.match(response.headers.get('WWW-Authenticate'), /^Basic /)
    if (response.status !== 200) assert.equal(await response.text(), '')
    return response
  }
  return { env, send, assets, attempts }
}

test('all paths and methods require valid Basic credentials before asset access', async () => {
  const { send, assets } = fixture()
  for (const path of ['/', '/index.html', '/index.html?q=x', '/nested/a.css', '/%2Findex.html', '/missing']) {
    for (const method of ['GET', 'HEAD', 'POST', 'OPTIONS']) {
      for (const auth of [undefined, 'Bearer ' + secret, 'Basic A', basic('missing separator'),
        basic('user:wrong'), basic('user:' + secret + 'x')]) {
        assert.equal((await send(auth, path, method)).status, 401)
      }
    }
  }
  assert.deepEqual(assets, [])
})

test('any username works with the correct UTF-8 password including a colon', async () => {
  const { send, assets, attempts } = fixture()
  for (const user of ['', 'ana', 'bob']) {
    const response = await send(basic(user + ':' + secret), '/index.html')
    assert.equal(await response.text(), 'private')
  }
  assert.equal(assets.length, 3)
  assert.deepEqual(attempts, [])
})

test('missing or short secrets disable the panel even for matching credentials', async () => {
  const { env, send, assets } = fixture()
  for (const value of [undefined, '', '12345678901', '😀'.repeat(6)]) {
    env.PANEL_CLAVE = value
    assert.equal((await send(basic('a:' + value))).status, 503)
  }
  assert.deepEqual(assets, [])
})

test('failed credentials count by IP and limiter failures deny access', async () => {
  const { env, send, assets, attempts } = fixture()
  const wrong = basic('a:wrong')
  assert.equal((await send(wrong)).status, 401)
  assert.deepEqual(attempts, [ip])
  env.FAILED_AUTH.limit = () => ({ success: false })
  assert.equal((await send(wrong)).status, 429)
  env.FAILED_AUTH.limit = async () => { throw new Error('offline') }
  assert.equal((await send(wrong)).status, 503)
  env.FAILED_AUTH.limit = () => ({})
  assert.equal((await send(wrong)).status, 503)
  assert.deepEqual(assets, [])
})
