import { adminRequest } from './admin.mjs'
import { hash, random, seal, open, oauthClient } from './oauth.mjs'
import { syncGithub, discover } from './github.mjs'
import { redisStore } from './cloud-store.mjs'
const lifetime = 14 * 86400
const sessionName = '__Host-cd_sid'
const verifierName = '__Host-cd_verifier'
const cookie = (name, value, ttl) =>
  name + '=' + value + '; Max-Age=' + ttl + '; Path=/; HttpOnly; Secure; SameSite=Lax'
const json = (obj, status = 200, extra = {}) =>
  Response.json(obj, { status, headers: { 'Cache-Control': 'private, no-store', ...extra } })
const fail = (status, error) => json({ error }, status)
function redirect(location, cookies = []) {
  const headers = new Headers({ location, 'Cache-Control': 'private, no-store' })
  for (const c of cookies) headers.append('Set-Cookie', c)
  return new Response(null, { status: 302, headers })
}
function parseAccount(header) {
  const [id, sid] = header?.split('.') ?? []
  if (!/^[1-9]\d{0,15}$/.test(id) || !sid || !Number.isSafeInteger(+id)) return null
  return { id: +id, digest: hash(sid) }
}
function boundedSnapshot(items, warning, previous) {
  let size = 0
  const kept = []
  for (const item of items) {
    size += Buffer.byteLength(JSON.stringify(item)) + 1
    if (size > 3100000) {
      warning = 'Import capped at the response size limit. Older items may be missing.'
      break
    }
    kept.push(item)
  }
  const synced = new Date().toISOString()
  return { items: kept, synced, checkpoint: warning ? previous?.checkpoint : synced, warning }
}
export function createCloudApp(
  env,
  { request = fetch, store = redisStore(env, request), sync = syncGithub, search = discover } = {},
) {
  const oauth = oauthClient(env, request)
  const origin = env.APP_URL?.replace(/\/$/, '')
  const callback = origin + '/auth/github/callback'
  const configured = !!(store && oauth.enabled && origin?.startsWith('https://'))
  return async function handle(req) {
    try {
      const url = new URL(req.url),
        q = url.searchParams
      const path = url.pathname === '/api/deck' ? '/' + (q.get('route') || '') : url.pathname
      const get = req.method === 'GET'
      if (!get && req.method !== 'POST') return fail(405, 'Unsupported method')
      if (get && path === '/health') return json({ ok: true, configured })
      if (!get && req.headers.get('origin') !== origin) return fail(403, 'Invalid origin')
      if (get && ['/api/public', '/api/discover'].includes(path) && !configured)
        return fail(502, 'Use browser public lookup')
      if (!configured || url.origin !== origin) {
        if (path === '/api/session' && get) return json({ configured: false })
        if (path === '/auth/github' && get) return redirect('/?error=configuration')
        return fail(503, 'Use the configured production domain.')
      }
      const cookies = Object.fromEntries(
        (req.headers.get('cookie') || '').split(/; */).map((c) => c.split('=')),
      )
      const ip = hash(req.headers.get('x-real-ip') || 'anonymous')
      if (path === '/api/admin') {
        const result = await adminRequest({
          env,
          store,
          secure: true,
          cookies,
          get,
          body: get ? null : await req.json().catch(() => null),
          cursor: q.get('cursor') || '0',
          ip,
        })
        return json(result.data, result.status, result.cookie ? { 'Set-Cookie': result.cookie } : {})
      }
      if (path === '/auth/github' && get) {
        if (!(await store.limit('oauth:' + ip, 15, 60))) return fail(429, 'Please retry in one minute.')
        const verifier = random(),
          state = random()
        await store.issue(hash(verifier + state))
        return redirect(
          'https://github.com/login/oauth/authorize?' +
            new URLSearchParams({
              client_id: oauth.client_id,
              scope: '',
              redirect_uri: callback,
              state,
              code_challenge: hash(verifier),
              code_challenge_method: 'S256',
            }),
          [cookie(verifierName, verifier, 600)],
        )
      }
      if (path === '/auth/github/callback' && get) {
        const verifier = cookies[verifierName],
          state = q.get('state'),
          code = q.get('code')
        const clear = cookie(verifierName, '', 0)
        const denied = () => redirect('/?error=oauth', [clear])
        if (!verifier || !state || !code || !(await store.consume(hash(verifier + state)))) return denied()
        try {
          const grant = await oauth.grant({ code, code_verifier: verifier, redirect_uri: callback })
          const { id, login } = await oauth.identity(grant.access)
          const sid = random()
          await store.login(id, {
            login,
            session: hash(sid),
            credential: seal(id, grant, oauth.key).toString('base64'),
            until: String(Date.now() + lifetime * 1000),
            next: '0',
            busy: '0',
            failures: '0',
            warning: '',
          })
          return redirect('/app', [clear, cookie(sessionName, id + '.' + sid, lifetime)])
        } catch {
          return denied()
        }
      }
      const account = parseAccount(cookies[sessionName])
      const { id, digest } = account || {}
      if (!get && path === '/api/presence') {
        if (!account || String(id) !== req.headers.get('x-workspace-id') || !(await store.touch(id, digest)))
          return fail(401, 'Sign in again.')
        return json({ ok: true })
      }
      const row = account ? await store.get(id, digest) : null
      if (get && path === '/api/session' && !row) return json({ configured: true })
      if (get && ['/api/public', '/api/discover'].includes(path)) {
        if (req.headers.get('sec-fetch-site') === 'cross-site') return fail(403, 'Invalid origin')
        const useGrant = row && path === '/api/discover'
        if (!(await store.limit('lookup:' + (useGrant ? id : ip), useGrant ? 15 : 3, 60)))
          return fail(429, 'Search limit reached.')
        try {
          if (path === '/api/public') {
            const data = await sync({ login: q.get('login') })
            return json(boundedSnapshot(data.items, data.warning))
          }
          return json(
            await search({
              query: q.get('q') || '',
              token: useGrant ? open(id, Buffer.from(row.credential, 'base64'), oauth.key).access : undefined,
            }),
          )
        } catch (e) {
          return fail(e.retryAt ? 429 : 502, 'Public data unavailable.')
        }
      }
      if (!row) return fail(401, 'Sign in again.')
      if (!get && String(id) !== req.headers.get('x-workspace-id'))
        return fail(409, 'Account changed. Reload the workspace.')
      const snapshot = JSON.parse(row.snapshot || '{"items":[]}')
      if (get && ['/api/session', '/api/export'].includes(path)) {
        const syncing = Number(row.busy) > Date.now()
        return json(
          {
            configured: true,
            cloud: true,
            user: { id, login: row.login, avatar: 'https://avatars.githubusercontent.com/u/' + id },
            preferences: JSON.parse(row.preferences || '{}'),
            items: snapshot.items,
            synced: snapshot.synced,
            warning: row.warning || snapshot.warning,
            syncing,
            needsSync: !syncing && Number(row.next) <= Date.now(),
          },
          200,
          path === '/api/export' ? { 'Content-Disposition': 'attachment; filename="contrideck.json"' } : {},
        )
      }
      if (!get && path === '/api/preferences') {
        const text = await req.text()
        if (Buffer.byteLength(text) > 524288) return fail(413, 'Preferences exceed 512 KiB.')
        let data
        try {
          data = JSON.parse(text)
        } catch {}
        if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(400, 'Invalid preferences.')
        if (!(await store.update(id, digest, { preferences: text }))) return fail(401, 'Sign in again.')
        return json({ ok: true })
      }
      if (!get && ['/api/delete', '/api/disconnect', '/api/logout'].includes(path)) {
        await store.end(id, digest, path === '/api/delete')
        return json({ ok: true }, 200, { 'Set-Cookie': cookie(sessionName, '', 0) })
      }
      if (!get && path === '/api/sync') {
        if (Number(row.busy) > Date.now() || !(await store.limit('sync:' + digest, 1, 30)))
          return fail(429, 'Sync already requested. Please wait.')
        if (!(await store.update(id, digest, { busy: String(Date.now() + 70000) })))
          return fail(401, 'Sign in again.')
        try {
          let grant = open(id, Buffer.from(row.credential, 'base64'), oauth.key)
          if (grant.refresh && grant.expires && Date.now() >= grant.expires - 60000) {
            grant = await oauth.refresh(grant.refresh)
            if (!(await store.update(id, digest, { credential: seal(id, grant, oauth.key).toString('base64') })))
              return fail(401, 'Sign in again.')
          }
          let user
          try {
            user = await oauth.identity(grant.access)
          } catch (err) {
            if (err.status === 401 && grant.refresh) {
              grant = await oauth.refresh(grant.refresh)
              if (!(await store.update(id, digest, { credential: seal(id, grant, oauth.key).toString('base64') })))
                return fail(401, 'Sign in again.')
              user = await oauth.identity(grant.access)
            } else throw err
          }
          if (user.id !== id) throw Error('Identity mismatch')
          const since =
            user.login === row.login && Date.now() - Date.parse(snapshot.checkpoint) < 7 * 86400000
              ? snapshot.checkpoint
              : undefined
          const result = await sync({ login: user.login, token: grant.access, since, items: snapshot.items })
          const fresh = boundedSnapshot(result.items, result.warning, snapshot)
          if (
            !(await store.update(id, digest, {
              login: user.login,
              snapshot: JSON.stringify(fresh),
              next: String(Date.now() + 900000),
              busy: '0',
              failures: '0',
              warning: '',
            }))
          )
            return fail(401, 'Sign in again.')
          return json({ syncing: false })
        } catch (e) {
          const authFailed = e.status === 401
          const failures = Number(row.failures || 0)
          const backoff = authFailed ? 86400000 : 120000 * 2 ** Math.min(failures, 5)
          const retry = Math.max(e.retryAt || 0, Date.now() + backoff)
          const warning = authFailed
            ? 'GitHub authorization expired. Cached data retained. Reconnect GitHub to resume syncing.'
            : 'Sync failed. Cached data retained. Retry after ' +
              new Date(retry).toISOString() +
              ' or reconnect GitHub.'
          await store.update(id, digest, {
            busy: '0',
            next: String(retry),
            failures: String(failures + 1),
            warning,
          })
          return fail(authFailed ? 401 : e.retryAt ? 429 : 502, warning)
        }
      }
      return fail(404, 'Unknown endpoint')
    } catch {
      return fail(503, 'Workspace storage unavailable. Please retry.')
    }
  }
}
