import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, createHash, scryptSync } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createCloudApp } from './cloud.mjs'
import { redisStore } from './cloud-store.mjs'
const origin = 'https://example.vercel.app'
const config = JSON.parse(readFileSync('vercel.json'))
const env = {
  APP_URL: origin,
  AUTH_GITHUB_ID: 'client',
  AUTH_GITHUB_SECRET: 'secret',
  TOKEN_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
}
function fixture() {
  const accounts = new Map(),
    pending = new Set()
  const store = {
    limit: async () => true,
    issue: (k) => pending.add(k),
    consume: (k) => pending.delete(k),
    login: (id, v) => accounts.set(id, { ...accounts.get(id), ...v }),
    get: (id, s) => (accounts.get(id)?.session === s ? accounts.get(id) : null),
    update(id, s, v) {
      if (!this.get(id, s)) return 0
      Object.assign(accounts.get(id), v)
      return 1
    },
    end(id, s, erase) {
      if (!this.get(id, s)) return
      if (erase) accounts.delete(id)
      else delete accounts.get(id).session
    },
  }
  let verifier
  const request = async (url, opts) => {
    if (url.endsWith('/user')) {
      const id = Number(opts.headers.Authorization.split('-').pop())
      return Response.json({ id, login: 'user' + id })
    }
    assert.equal(opts.body.get('redirect_uri'), origin + '/auth/github/callback')
    verifier = opts.body.get('code_verifier')
    return Response.json({ access_token: 'access-' + opts.body.get('code'), scope: '' })
  }
  const sync = async ({ login }) => ({ items: [{ id: login + '-only' }] })
  // A fresh handler for every invocation exercises cold starts.
  const run = (path, cookie = '', data, owner = 1, from = origin, custom = sync) => {
    const [pathname, query] = path.split('?')
    const rewrite = config.rewrites.find((rule) => rule.source === pathname)
    assert.ok(rewrite)
    return createCloudApp(env, { store, request, sync: custom })(
      new Request(origin + rewrite.destination + (query ? '&' + query : ''), {
        method: data ? 'POST' : 'GET',
        headers: { cookie, origin: from, 'x-workspace-id': String(owner) },
        body: JSON.stringify(data),
      }),
    )
  }
  async function login(id) {
    const start = await run('/auth/github')
    const url = new URL(start.headers.get('location')),
      c = start.headers.get('set-cookie').split(';')[0]
    assert.equal(url.searchParams.get('scope'), '')
    assert.equal(url.searchParams.get('redirect_uri'), origin + '/auth/github/callback')
    const path = '/auth/github/callback?code=' + id + '&state=' + url.searchParams.get('state')
    assert.equal((await run(path, '')).headers.get('location'), '/?error=oauth')
    const done = await run(path, c)
    assert.equal(done.headers.get('location'), '/app')
    assert.equal(
      url.searchParams.get('code_challenge'),
      createHash('sha256').update(verifier).digest('base64url'),
    )
    assert.equal((await run(path, c)).headers.get('location'), '/?error=oauth')
    const header = done.headers.getSetCookie().at(-1)
    assert.match(header, /HttpOnly; Secure; SameSite=Lax/)
    assert.ok(!header.includes('access-'))
    return header.split(';')[0]
  }
  return { run, accounts, login }
}
test('hosted OAuth verifies PKCE and one-use state, then syncs across cold starts', async () => {
  const { login, run, accounts } = fixture()
  const cookie = await login(1)
  assert.ok(!JSON.stringify(accounts.get(1)).includes('access-'))
  assert.equal((await (await run('/api/session', cookie)).json()).needsSync, true)
  assert.equal((await run('/api/sync', cookie, {})).status, 200)
  const data = await (await run('/api/session', cookie)).json()
  assert.equal(data.needsSync, false)
  assert.equal(data.items[0].id, 'user1-only')
  assert.equal(data.credential, undefined)
})
test('hosted private notes, export, logout, disconnect, deletion and account isolation', async () => {
  const { login, run, accounts } = fixture()
  const a = await login(1),
    b = await login(2)
  assert.equal(
    (await run('/api/preferences', a, { note: 'private' }, 1, 'https://other.example')).status,
    403,
  )
  assert.equal((await run('/api/preferences', a, { note: 'private' }, 2)).status, 409)
  assert.equal((await run('/api/preferences', a, { note: 'private' })).status, 200)
  assert.deepEqual((await (await run('/api/export', b)).json()).preferences, {})
  await run('/api/logout', a, {})
  assert.equal((await run('/api/export', a)).status, 401)
  const restored = await login(1)
  assert.equal((await (await run('/api/export', restored)).json()).preferences.note, 'private')
  await run('/api/disconnect', restored, {})
  assert.equal((await run('/api/export', restored)).status, 401)
  await run('/api/delete', b, {}, 2)
  assert.equal(accounts.has(2), false)
})
test('late cloud sync cannot restore deleted data', async () => {
  const { login, run, accounts } = fixture()
  const cookie = await login(1)
  const response = await run('/api/sync', cookie, {}, 1, origin, async () => {
    await run('/api/delete', cookie, {})
    return { items: [{ id: 'late' }] }
  })
  assert.equal(response.status, 401)
  assert.equal(accounts.has(1), false)
})
test('unconfigured cloud deployment shows setup without exposing credentials', async () => {
  const app = createCloudApp({})
  assert.deepEqual(await (await app(new Request(origin + '/api/session'))).json(), { configured: false })
  assert.equal(
    (await app(new Request(origin + '/auth/github'))).headers.get('location'),
    '/?error=configuration',
  )
})
test('Redis REST adapter enforces session binding and expiration', async () => {
  let until = Date.now() + 10000
  const store = redisStore(
    { KV_REST_API_URL: 'https://redis.example', KV_REST_API_TOKEN: 'test' },
    async (url, opts) => {
      assert.equal(opts.headers.Authorization, 'Bearer test')
      const [method, key] = JSON.parse(opts.body)
      assert.equal(method, 'HMGET')
      assert.equal(key, 'cd:v1:account:9')
      return Response.json({ result: ['digest', String(until), 'login'] })
    },
  )
  assert.equal((await store.get(9, 'digest')).login, 'login')
  assert.equal(await store.get(9, 'other'), null)
  until = 0
  assert.equal(await store.get(9, 'digest'), null)
})

test('hosted admin is isolated across cold starts, handles old accounts and excludes idle users', async () => {
  const salt = randomBytes(16).toString('hex'),
    password = randomBytes(16).toString('hex')
  const config = {
    ...env,
    ADMIN_USERNAME: 'owner',
    ADMIN_PASSWORD_HASH:
      salt + ':' + scryptSync(password, salt, 32, { N: 32768, maxmem: 64 * 1024 * 1024 }).toString('hex'),
  }
  const keys = new Set()
  const store = {
    limit: () => true,
    startAdmin: (k) => keys.add(k),
    checkAdmin: (k) => keys.has(k),
    revokeAdmin: (k) => keys.delete(k),
    directory: async () => ({ next: '0', rows: [['7', 'test', '', '', Date.now() - 130000, 1, 1]] }),
  }
  const run = (cookie = '', body) =>
    createCloudApp(config, { store })(
      new Request(origin + '/api/deck?route=api/admin', {
        method: body ? 'POST' : 'GET',
        headers: { cookie, origin },
        body: JSON.stringify(body),
      }),
    )
  assert.equal((await run()).status, 401)
  const auth = await run('', { username: 'owner', password })
  const cookie = auth.headers.get('set-cookie')
  assert.match(cookie, /__Host-cd_admin=.*HttpOnly; SameSite=Strict; Max-Age=3600; Secure/)
  const sid = cookie.split(';')[0]
  const response = await run(sid)
  assert.match(response.headers.get('cache-control'), /no-store/)
  const { users } = await response.json()
  assert.equal(users[0].live, false)
  assert.equal(users[0].registered, null)
  assert.equal(users[0].connected, true)
  await run(sid, { action: 'logout' })
  assert.equal((await run(sid)).status, 401)
})

test('hosted sync applies exponential backoff on transient failures and refreshes expiring tokens', async () => {
  const { login, run, accounts } = fixture()
  const cookie = await login(1)
  // 1. Transient sync failures increase retry backoff exponentially
  const failSync = async () => {
    throw new Error('GitHub timeout')
  }
  const r1 = await run('/api/sync', cookie, {}, 1, origin, failSync)
  assert.equal(r1.status, 502)
  const firstNext = Number(accounts.get(1).next)
  assert.equal(accounts.get(1).failures, '1')

  // Second failure doubles the backoff window
  const r2 = await run('/api/sync', cookie, {}, 1, origin, failSync)
  assert.equal(r2.status, 502)
  assert.equal(accounts.get(1).failures, '2')
  assert.ok(Number(accounts.get(1).next) > firstNext + 100000)

  // 2. Auth 401 stops rapid retries with clear reconnect message
  const app = createCloudApp(env, {
    store: {
      limit: async () => true,
      get: () => accounts.get(1),
      update: (id, s, v) => {
        Object.assign(accounts.get(1), v)
        return 1
      },
    },
    request: async () => new Response('Bad credentials', { status: 401 }),
    sync: async () => ({ items: [] }),
  })
  const authFail = await app(
    new Request(origin + '/api/deck?route=api/sync', {
      method: 'POST',
      headers: { cookie, origin, 'x-workspace-id': '1' },
      body: '{}',
    }),
  )
  assert.equal(authFail.status, 401)
  const body = await authFail.json()
  assert.match(body.error, /authorization expired/i)
  assert.ok(Number(accounts.get(1).next) > Date.now() + 80000000)
})
