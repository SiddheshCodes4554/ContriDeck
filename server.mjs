import { adminRequest } from './admin.mjs'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { random, hash, seal, open, oauthClient } from './oauth.mjs'
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const minute = 60_000
const day = 1440 * minute

async function jsonBody(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 512 * 1024) return null
    chunks.push(chunk)
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString())
    if (data && typeof data === 'object' && !Array.isArray(data)) return data
  } catch {}
  return null
}

import { syncGithub, discover } from './github.mjs'

export function createApp(
  env = process.env,
  request = fetch,
  sync = syncGithub,
  search = discover,
  desktop = null,
) {
  const base = new URL(env.APP_URL || 'http://localhost:4173')
  const secure = base.protocol === 'https:'
  if (!secure && !['localhost', '127.0.0.1'].includes(base.hostname)) throw new Error('Use HTTPS')
  const oauth = oauthClient(env, request)
  if (desktop && (!['localhost', '127.0.0.1'].includes(base.hostname) || secure || oauth.enabled))
    throw Error('Desktop mode only supports a local, separate workspace.')
  let pairedOwner
  const sessionSalt = desktop ? random() : ''
  const sessionHash = (value) => hash(sessionSalt + value)
  const callback = base.origin + '/auth/github/callback'
  const interval = Number(env.SYNC_MINUTES || 15) * minute
  if (!Number.isFinite(interval) || interval < minute) throw new Error('Invalid SYNC_MINUTES')
  const db = new DatabaseSync(env.DB_PATH || 'contrideck.sqlite')
  if (db.prepare('PRAGMA user_version').get().user_version > 1) throw new Error('Unsupported schema')
  db.exec(readFileSync(new URL('./migrations/001.sql', import.meta.url), 'utf8'))
  const sql = (text) => db.prepare(text)
  db.exec(`
    CREATE TABLE IF NOT EXISTS account_activity(
      owner INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      registered INTEGER, connected INTEGER, seen INTEGER
    ) STRICT;
    INSERT OR IGNORE INTO account_activity(owner) SELECT id FROM users;
    CREATE TRIGGER IF NOT EXISTS account_created AFTER INSERT ON users BEGIN
      INSERT INTO account_activity(owner,registered) VALUES(new.id,unixepoch()*1000);
    END;
    CREATE TABLE IF NOT EXISTS admin_sessions(digest TEXT PRIMARY KEY, expires INTEGER NOT NULL) STRICT;
  `)
  const adminStore = {
    limit: allowed,
    startAdmin(digest, ttl) {
      sql('DELETE FROM admin_sessions WHERE expires<=?').run(Date.now())
      sql('INSERT INTO admin_sessions VALUES(?,?)').run(digest, Date.now() + ttl * 1000)
    },
    revokeAdmin: (d) => sql('DELETE FROM admin_sessions WHERE digest=?').run(d),
    checkAdmin: (d) => sql('SELECT 1 FROM admin_sessions WHERE digest=? AND expires>?').get(d, Date.now()),
    directory(cursor) {
      const records = sql(`SELECT id,login,registered,connected,seen,credential IS NOT NULL as linked,
        EXISTS (SELECT 1 FROM sessions WHERE owner=users.id AND expires>?) AS active
        FROM users LEFT JOIN account_activity ON users.id=account_activity.owner
        WHERE id>? ORDER BY id LIMIT 201`).all(Date.now(), Number(cursor))
      return {
        next: records.length > 200 ? String(records[199].id) : '0',
        rows: records
          .slice(0, 200)
          .map((r) => [r.id, r.login, r.registered, r.connected, r.seen, r.linked, r.active]),
      }
    },
  }
  const contributions = (id) =>
    sql('SELECT record FROM contributions WHERE owner=?')
      .all(id)
      .map((x) => JSON.parse(x.record))
      .sort((a, b) => b.updated.localeCompare(a.updated))
  const active = new Set()
  let closed = false

  async function authorization(row) {
    const credentials = open(row.id, row.credential, oauth.key)
    if (!credentials.expires || credentials.expires > Date.now() + minute) return credentials.access
    if (!credentials.refresh) throw new Error('Reauthorization needed')
    const next = await oauth.grant({ grant_type: 'refresh_token', refresh_token: credentials.refresh })
    const blob = seal(row.id, next, oauth.key)
    if (
      closed ||
      !sql('UPDATE users SET credential=? WHERE id=? AND credential=?').run(blob, row.id, row.credential)
        .changes
    )
      throw new Error('Session changed')
    row.credential = blob
    return next.access
  }

  async function refresh(row) {
    const { id, synced, reconciled } = row
    if (closed || active.has(id) || (!desktop && !oauth.enabled)) return
    const started = Date.now()
    const full = !reconciled || started - reconciled >= day
    sql('UPDATE users SET attempted=? WHERE id=?').run(started, id)
    active.add(id)
    try {
      const token = desktop ? undefined : await authorization(row)
      const { login, id: owner } = desktop ? await desktop.identity() : await oauth.identity(token)
      if (owner !== id) throw new Error('Unexpected account')
      const since = !full && synced && login === row.login ? new Date(synced).toISOString() : undefined
      const { items, warning } = await sync({
        login,
        token,
        transport: desktop?.request,
        since,
        items: contributions(id),
      })
      if (desktop && (await desktop.identity()).id !== id) throw Error('Unexpected account')
      // A stale request must never write after logout + disconnect or account recreation.
      if (closed || !sql('SELECT id FROM users WHERE id=? AND credential=?').get(id, row.credential)) return
      db.exec('BEGIN IMMEDIATE')
      try {
        sql('DELETE FROM contributions WHERE owner=?').run(id)
        const save = sql(
          'INSERT INTO contributions VALUES (?,?,?) ON CONFLICT(owner,node) DO UPDATE SET record=excluded.record',
        )
        for (const item of items) save.run(id, item.id, JSON.stringify(item))
        sql('UPDATE users SET login=?, synced=?, reconciled=?, warning=?, failures=0, due=? WHERE id=?').run(
          login,
          warning ? synced : started,
          full && !warning ? started : reconciled,
          warning || null,
          Date.now() + interval,
          id,
        )
        db.exec('COMMIT')
      } catch (err) {
        db.exec('ROLLBACK')
        throw err
      }
    } catch (err) {
      if (closed) return
      const due =
        Math.max(Number(err.retryAt) || 0, Date.now() + minute * 2 ** Math.min(row.failures, 7)) +
        Math.round(Math.random() * 10000)
      const warning = err.retryAt
        ? 'GitHub rate limit. Retry after ' + new Date(due).toISOString()
        : desktop
          ? 'Sync paused. Check your network and confirm the active gh account is @' +
            row.login +
            '. Cached contributions retained.'
          : 'Sync failed. Cached data retained. Check your connection or sign in again.'
      sql('UPDATE users SET failures=failures+1,due=?,warning=? WHERE id=? AND credential=?').run(
        due,
        warning,
        id,
        row.credential,
      )
    } finally {
      active.delete(id)
    }
  }
  function tick() {
    const now = Date.now()
    sql('DELETE FROM sessions WHERE expires<=?').run(now)
    sql('DELETE FROM authorizations WHERE expires<=?').run(now)
    const rows = sql(
      'SELECT * FROM users WHERE credential IS NOT NULL AND due<=? AND EXISTS (SELECT 1 FROM sessions WHERE owner=users.id) ORDER BY due LIMIT 4',
    ).all(now)
    for (const row of rows) {
      if (desktop && row.id !== pairedOwner) continue
      if (active.size >= 3) break
      void refresh(row)
    }
  }
  const timer = setInterval(tick, 15000).unref()
  const budgets = new Map()
  function allowed(key, max) {
    const now = Date.now()
    if (budgets.size > 4096) {
      for (const [k, v] of budgets) if (now >= v.end) budgets.delete(k)
      if (!budgets.has(key) && budgets.size > 4096) return false
    }
    if (!budgets.has(key) || now >= budgets.get(key).end) budgets.set(key, { count: 0, end: now + minute })
    return ++budgets.get(key).count <= max
  }

  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' https://api.github.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://avatars.githubusercontent.com https://github.com; font-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    )
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    const json = (data, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(data))
    }
    const fail = (status, error) => json({ error }, status)
    const redirect = (location) => {
      res.writeHead(302, { Location: location })
      res.end()
    }
    const prefix = secure ? '__Host-cd_' : 'cd_'
    const cookies = Object.fromEntries((req.headers.cookie || '').split(/; */).map((x) => x.split('=')))
    const cookie = (name, value, ttl) =>
      res.appendHeader(
        'Set-Cookie',
        prefix +
          name +
          '=' +
          value +
          '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
          ttl +
          (secure ? '; Secure' : ''),
      )
    try {
      const { pathname: path, searchParams: params } = new URL(req.url, base)
      const get = req.method === 'GET'
      if (req.headers.host !== base.host) return fail(400, 'Unexpected host')
      if (!get && req.method !== 'POST') return fail(405, 'Unsupported method')
      if (!get && req.headers.origin !== base.origin) return fail(403, 'Invalid origin')
      if (get && path === '/health') return json({ ok: sql('SELECT 1 AS ok').get().ok === 1 })
      const ip = req.socket.remoteAddress
      if (path === '/api/admin') {
        const result = await adminRequest({
          env,
          store: adminStore,
          secure,
          cookies,
          get,
          body: get ? null : await jsonBody(req),
          cursor: params.get('cursor') || '0',
          ip,
        })
        if (result.cookie) res.setHeader('Set-Cookie', result.cookie)
        return json(result.data, result.status)
      }
      const digest = sessionHash(cookies[prefix + 'sid'] || '')
      const row = sql(
        'SELECT users.* FROM sessions JOIN users ON users.id=owner WHERE digest=? AND expires>?',
      ).get(digest, Date.now())
      if (get && path === '/auth/github') {
        if (!oauth.enabled) return redirect('/?error=configuration')
        if (!allowed('auth' + ip, 15)) return fail(429, 'Too many attempts')
        const verifier = random(),
          state = random()
        sql('INSERT INTO authorizations VALUES(?,?)').run(hash(verifier + state), Date.now() + 10 * minute)
        cookie('verifier', verifier, 600)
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
        )
      }
      if (get && path === '/auth/github/callback') {
        const verifier = cookies[prefix + 'verifier'],
          state = params.get('state'),
          code = params.get('code')
        cookie('verifier', '', 0)
        if (
          !oauth.enabled ||
          !verifier ||
          !state ||
          !code ||
          !sql('DELETE FROM authorizations WHERE digest=? AND expires>?').run(
            hash(verifier + state),
            Date.now(),
          ).changes
        )
          return redirect('/?error=oauth')
        try {
          const grant = await oauth.grant({ code, code_verifier: verifier, redirect_uri: callback })
          const { id, login } = await oauth.identity(grant.access)
          sql(
            'INSERT INTO users(id,login,credential) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login,credential=excluded.credential,due=0,failures=0',
          ).run(id, login, seal(id, grant, oauth.key))
          sql('UPDATE account_activity SET connected=?,seen=? WHERE owner=?').run(Date.now(), Date.now(), id)
          const sid = random()
          sql('DELETE FROM sessions WHERE digest=?').run(digest)
          sql('INSERT INTO sessions VALUES(?,?,?)').run(sessionHash(sid), id, Date.now() + 14 * day)
          cookie('sid', sid, 14 * 86400)
          void refresh(sql('SELECT * FROM users WHERE id=?').get(id))
          return redirect('/app')
        } catch {
          return redirect('/?error=oauth')
        }
      }

      if (path.startsWith('/api/')) {
        if (!allowed('api' + (row?.id || ip), 180)) return fail(429, 'Slow down and retry shortly')
        if (get && path === '/api/session' && !row)
          return json({ configured: oauth.enabled, desktop: !!desktop })
        if (desktop && !get && path === '/api/pair') {
          if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) return fail(403, 'Local access only')
          if (!allowed('pair' + ip, 8)) return fail(429, 'Too many attempts. Wait a minute.')
          const body = await jsonBody(req)
          let identity
          try {
            identity = await desktop.pair(body?.code)
          } catch (err) {
            return fail(502, err.message)
          }
          if (!identity)
            return fail(
              403,
              'Invalid or expired pairing code. Press Enter in the contriDeck terminal for a new code.',
            )
          const { id, login } = identity
          pairedOwner = id
          sql('DELETE FROM sessions').run()
          sql('UPDATE users SET credential=NULL').run()
          sql(
            'INSERT INTO users(id,login,credential) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET login=excluded.login,credential=excluded.credential,due=0,failures=0',
          ).run(id, login, randomBytes(32))
          sql('UPDATE account_activity SET connected=?,seen=? WHERE owner=?').run(Date.now(), Date.now(), id)
          const sid = random()
          sql('INSERT INTO sessions VALUES(?,?,?)').run(sessionHash(sid), id, Date.now() + day)
          cookie('sid', sid, 86400)
          void refresh(sql('SELECT * FROM users WHERE id=?').get(id))
          return json({ ok: true })
        }
        if (get && (path === '/api/public' || path === '/api/discover')) {
          if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403, 'Invalid origin')
          const lookup = path === '/api/public'
          const login = params.get('login') || '',
            query = params.get('q') || ''
          if (lookup ? !/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(login) : query.length > 240)
            return fail(400, 'Invalid search')
          const authenticated = row && !lookup && !desktop
          if (!allowed('search' + (authenticated ? row.id : 'guest'), authenticated ? 15 : 3))
            return fail(429, 'Search limit reached. Try again in a minute.')
          try {
            const token = authenticated ? open(row.id, row.credential, oauth.key).access : undefined
            return json(lookup ? await sync({ login, items: [] }) : await search({ query, token }))
          } catch (err) {
            return err.retryAt
              ? fail(429, 'GitHub rate limit reached. Try again later.')
              : fail(502, 'Could not fetch public data. Check GitHub access and your search.')
          }
        }
        if (!row) return fail(401, 'Sign in again')
        const id = row.id
        if (!get && req.headers['x-workspace-id'] && req.headers['x-workspace-id'] !== String(id))
          return fail(409, 'Account changed. Reload this tab before saving.')
        if (!get && path === '/api/presence') {
          sql('UPDATE account_activity SET seen=? WHERE owner=?').run(Date.now(), id)
          return json({ ok: true })
        }
        if (get && ['/api/session', '/api/export'].includes(path)) {
          if (path === '/api/export')
            res.setHeader('Content-Disposition', 'attachment; filename="contrideck.json"')
          return json({
            configured: oauth.enabled,
            desktop: !!desktop,
            user: { id, login: row.login, avatar: 'https://avatars.githubusercontent.com/u/' + id },
            items: contributions(id),
            preferences: JSON.parse(row.preferences),
            synced: row.synced ? new Date(row.synced).toISOString() : undefined,
            syncing: active.has(id),
            warning: row.warning || undefined,
          })
        }
        if (!get) {
          const data = await jsonBody(req)
          if (!data) return fail(400, 'Expected a JSON object up to 512 KiB')
          if (path === '/api/preferences') {
            if (
              !sql(
                'UPDATE users SET preferences=? WHERE id=? AND EXISTS (SELECT 1 FROM sessions WHERE digest=? AND owner=?)',
              ).run(JSON.stringify(data), id, digest, id).changes
            )
              return fail(401, 'Sign in again')
            return json({ ok: true })
          }
          if (path === '/api/sync') {
            const fresh = sql('SELECT users.* FROM sessions JOIN users ON users.id=owner WHERE digest=?').get(
              digest,
            )
            if (!fresh || (!desktop && !oauth.enabled)) return fail(401, 'Sign in again')
            if (!active.has(id)) {
              if (
                active.size >= 3 ||
                fresh.attempted > Date.now() - 30000 ||
                (fresh.failures && fresh.due > Date.now())
              )
                return fail(429, fresh.warning || 'Please wait before syncing again')
              void refresh(fresh)
            }
            return json({ syncing: true }, 202)
          }
          if (['/api/delete', '/api/disconnect', '/api/logout'].includes(path)) {
            if (!sql('SELECT owner FROM sessions WHERE digest=? AND owner=?').get(digest, id))
              return fail(401, 'Sign in again')
            if (path === '/api/delete') sql('DELETE FROM users WHERE id=?').run(id)
            if (path === '/api/disconnect') {
              sql('DELETE FROM sessions WHERE owner=?').run(id)
              sql('UPDATE users SET credential=NULL WHERE id=?').run(id)
            }
            sql('DELETE FROM sessions WHERE digest=?').run(digest)
            cookie('sid', '', 0)
            if (desktop) {
              pairedOwner = undefined
              desktop.renew()
            }
            return json({ ok: true })
          }
        }
        return fail(404, 'Unknown route')
      }

      if (!get) return fail(405, 'Unsupported method')
      const types = {
        '.html': 'text/html',
        '.css': 'text/css',
        '.js': 'text/javascript',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.ico': 'image/x-icon',
        '.woff2': 'font/woff2',
        '.webp': 'image/webp',
      }
      const file = extname(path) ? path : '/index.html'
      if (!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(file) || !Object.hasOwn(types, extname(file)))
        return fail(404, 'Unknown file')
      try {
        const bytes = await readFile(resolve('dist', file.slice(1)))
        res.writeHead(200, { 'Content-Type': types[extname(file)] })
        return res.end(bytes)
      } catch {
        return fail(404, 'Build the web client first')
      }
    } catch {
      return fail(500, 'Request failed')
    }
  })
  server.on('close', () => {
    closed = true
    clearInterval(timer)
    db.close()
  })
  return server
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const url = new URL(process.env.APP_URL || 'http://localhost:4173')
  createApp().listen(Number(process.env.PORT || url.port || 4173), process.env.HOST || '127.0.0.1', () =>
    console.log('contriDeck listening for ' + url.origin),
  )
}
