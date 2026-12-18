import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { randomBytes, createHash, scryptSync } from 'node:crypto'
import { once } from 'node:events'
import { createApp } from './server.mjs'

const origin = 'http://localhost:4173'

async function fixture(t, importer, desktop, extra = {}) {
  const seen = []
  const env = {
    ...extra,
    DB_PATH: ':memory:',
    TOKEN_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    AUTH_GITHUB_SECRET: 'example',
    AUTH_GITHUB_ID: 'test',
  }
  const github = async (url, options) => {
    if (url.endsWith('/user')) {
      const id = Number(options.headers.Authorization.split('-').pop())
      return Response.json({ id, login: 'user' + id })
    }
    seen.push(options.body)
    return Response.json({ access_token: 'secret-' + options.body.get('code'), scope: '' })
  }
  const app = createApp(desktop ? { DB_PATH: ':memory:' } : env, github, importer, undefined, desktop)
  app.listen(0, '127.0.0.1')
  await once(app, 'listening')
  t.after(() => app.close())
  function call(path, cookie = '', data, from = origin) {
    return new Promise((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port: app.address().port,
          path,
          method: data ? 'POST' : 'GET',
          headers: { host: 'localhost:4173', cookie, origin: from },
        },
        (res) => {
          let text = ''
          res.setEncoding('utf8')
          res.on('data', (chunk) => {
            text += chunk
          })
          res.on('end', () =>
            resolve({
              status: res.statusCode,
              cookie: res.headers['set-cookie']?.at(-1),
              location: res.headers.location,
              body: text ? JSON.parse(text) : {},
            }),
          )
        },
      )
      req.on('error', reject)
      req.end(data ? JSON.stringify(data) : undefined)
    })
  }
  async function login(id) {
    const auth = await call('/auth/github')
    const params = new URL(auth.location).searchParams
    assert.equal(params.get('scope'), '')
    const verifier = auth.cookie.split(';')[0]
    const url = '/auth/github/callback?code=' + id + '&state=' + params.get('state')
    assert.equal((await call(url, 'cd_verifier=wrong')).location, '/?error=oauth')
    const response = await call(url, verifier)
    assert.equal(response.location, '/app')
    assert.match(response.cookie, /HttpOnly; SameSite=Lax/)
    assert.equal(
      createHash('sha256').update(seen.at(-1).get('code_verifier')).digest('base64url'),
      params.get('code_challenge'),
    )
    assert.equal((await call(url, verifier)).location, '/?error=oauth')
    return response.cookie.split(';')[0]
  }
  return { call, login }
}

test('OAuth state and PKCE, owner isolation, no token leaks, CSRF and retention', async (t) => {
  const { call, login } = await fixture(t, async ({ login }) => ({
    items: [
      { id: 'a', login },
      { id: 'a', login },
    ],
  }))
  const a = await login(1),
    b = await login(2)
  assert.equal((await call('/api/preferences', a, { note: 'private' }, 'https://example.org')).status, 403)
  assert.equal((await call('/api/preferences', a, { note: 'private', id: 2 })).status, 200)
  const other = await call('/api/export?id=1', b)
  assert.deepEqual(other.body.preferences, {})
  assert.deepEqual(other.body.items, [{ id: 'a', login: 'user2' }])
  assert.doesNotMatch(JSON.stringify(other.body), /secret-|private/)
  assert.equal((await call('/api/disconnect', a, {})).status, 200)
  assert.equal((await call('/api/export', a)).status, 401)
  const again = await login(1)
  assert.equal((await call('/api/session', again)).body.preferences.note, 'private')
  await call('/api/delete', again, {})
  assert.equal((await call('/api/export', again)).status, 401)
  assert.deepEqual((await call('/api/session', await login(1))).body.preferences, {})
  assert.equal((await call('/api/logout', b, {})).status, 200)
  assert.equal((await call('/api/export', b)).status, 401)
})

test('sync failures preserve privacy and enforce retry time', async (t) => {
  const { call, login } = await fixture(t, async () => {
    throw Object.assign(new Error('sensitive'), { retryAt: Date.now() + 120000 })
  })
  const sid = await login(3)
  const session = await call('/api/session', sid)
  assert.match(session.body.warning, /rate limit/)
  assert.doesNotMatch(session.body.warning, /sensitive/)
  assert.equal((await call('/api/sync', sid, {})).status, 429)
})

test('an in-flight import cannot recreate deleted account data', async (t) => {
  const pending = Promise.withResolvers()
  let runs = 0
  const { call, login } = await fixture(t, async () => (++runs === 1 ? pending.promise : { items: [] }))
  const sid = await login(9)
  assert.equal((await call('/api/session', sid)).body.syncing, true)
  await call('/api/delete', sid, {})
  const second = await login(9)
  pending.resolve({ items: [{ id: 'stale' }] })
  const session = await call('/api/session', second)
  assert.deepEqual(session.body.items, [])
})

test('public imports never use account credentials or replace session records', async (t) => {
  const { call, login } = await fixture(t, async ({ login, token }) => ({
    items: [{ id: login, authenticated: !!token }],
  }))
  const sid = await login(10)
  const publicResult = await call('/api/public?login=someone', sid)
  assert.deepEqual(publicResult.body.items, [{ id: 'someone', authenticated: false }])
  assert.equal((await call('/api/public?login=invalid%20user', sid)).status, 400)
  assert.deepEqual((await call('/api/session', sid)).body.items, [{ id: 'user10', authenticated: true }])
  assert.equal((await call('/api/delete', '', {})).status, 401)
  assert.equal((await call('/health')).body.ok, true)
})
import { localLogin, cliRequest } from './local-github.mjs'
test('desktop pairing validates origin, rejects reuse and isolates switched accounts', async (t) => {
  let account = 17
  const desktop = localLogin(async (path) => {
    assert.equal(path, '/user')
    return { login: 'dev' + account, id: account }
  })
  const { call } = await fixture(
    t,
    async ({ transport, token, login }) => {
      assert.equal(token, undefined)
      assert.equal(transport, desktop.request)
      return { items: [{ id: 'pr-' + login, updated: '2026-12-15' }] }
    },
    desktop,
  )
  const code = desktop.renew()
  assert.equal((await call('/api/pair', '', { code }, 'https://example.org')).status, 403)
  assert.equal((await call('/api/pair', '', { code: 'bad' })).status, 403)
  const pair = await call('/api/pair', '', { code })
  assert.equal(pair.status, 200)
  assert.equal((await call('/api/pair', '', { code })).status, 403)
  const cookie = pair.cookie.split(';')[0]
  const first = await call('/api/session', cookie)
  assert.equal(first.body.user.id, 17)
  assert.equal(first.body.items[0].id, 'pr-dev17')
  assert.equal(first.body.desktop, true)
  assert.equal(JSON.stringify(first.body).includes(code), false)
  await call('/api/preferences', cookie, { note: 'private' })
  account = 21
  const other = await call('/api/pair', '', { code: desktop.renew() })
  assert.equal((await call('/api/session', cookie)).body.user, undefined)
  const b = await call('/api/session', other.cookie.split(';')[0])
  assert.deepEqual(b.body.preferences, {})
  assert.equal(b.body.items[0].id, 'pr-dev21')
})
test('account change during desktop sync prevents data writes', async (t) => {
  let id = 1
  const desktop = localLogin(async () => ({ login: 'dev' + id, id }))
  const { call } = await fixture(
    t,
    async () => {
      id++
      return { items: [{ id: 'wrong' }] }
    },
    desktop,
  )
  const paired = await call('/api/pair', '', { code: desktop.renew() })
  const { body } = await call('/api/session', paired.cookie.split(';')[0])
  assert.deepEqual(body.items, [])
  assert.match(body.warning, /Sync paused/)
})
test('desktop mode rejects nonlocal configuration and CLI rejects mutations', () => {
  assert.throws(() =>
    createApp({ APP_URL: 'https://example.org' }, fetch, undefined, undefined, localLogin()),
  )
  assert.throws(() => cliRequest('/graphql', { query: 'mutation { deleteIssue }' }))
  assert.throws(() => cliRequest('/repos/owner/repo/issues'))
})
test('pairing retries after a network failure and is unavailable on hosted mode', async (t) => {
  let online = false
  const desktop = localLogin(async () => {
    if (!online) throw Error('offline')
    return { id: 1, login: 'dev' }
  })
  const code = desktop.renew()
  await assert.rejects(desktop.pair(code), /offline/)
  online = true
  assert.equal((await desktop.pair(code)).login, 'dev')
  const { call } = await fixture(t)
  assert.equal((await call('/api/pair', '', { code })).status, 401)
})

test('admin directory separates access, tracks sign-ins, live presence and deletion', async (t) => {
  const password = randomBytes(16).toString('hex'),
    salt = randomBytes(16).toString('hex')
  const { call, login } = await fixture(t, async () => ({ items: [] }), null, {
    ADMIN_USERNAME: 'owner',
    ADMIN_PASSWORD_HASH:
      salt + ':' + scryptSync(password, salt, 32, { N: 32768, maxmem: 64 * 1024 * 1024 }).toString('hex'),
  })
  const path = '/api/admin'
  const user = await login(13)
  assert.equal((await call(path, user)).status, 401)
  const creds = { username: 'owner', password }
  assert.equal((await call(path, '', creds, 'https://bad.example')).status, 403)
  assert.equal((await call(path, '', { ...creds, password: 'wrong' })).status, 401)
  const signed = await call(path, '', creds)
  assert.match(signed.cookie, /HttpOnly; SameSite=Strict/)
  const admin = signed.cookie.split(';')[0]
  const list = async () => (await call(path, admin)).body.users
  assert.equal((await call('/api/presence', user, {})).status, 200)
  const [row] = await list()
  assert.deepEqual(Object.keys(row).sort(), [
    'connected',
    'connectedAt',
    'id',
    'live',
    'login',
    'registered',
    'seen',
  ])
  assert.equal(row.login, 'user13')
  assert.ok(row.live && row.connected && row.registered)
  await call('/api/disconnect', user, {})
  assert.equal((await list())[0].connected, false)
  assert.equal((await list())[0].live, false)
  const again = await login(13)
  assert.equal((await list()).length, 1)
  assert.equal((await list())[0].registered, row.registered)
  await call('/api/delete', again, {})
  assert.deepEqual(await list(), [])
  await call(path, admin, { action: 'logout' })
  assert.equal((await call(path, admin)).status, 401)
  for (let n = 0; n < 3; n++) await call(path, '', {})
  assert.equal((await call(path, '', creds)).status, 429)
})
