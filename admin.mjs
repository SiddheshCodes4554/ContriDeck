import { scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { hash, random } from './oauth.mjs'

const derive = promisify(scrypt)
const ttl = 3600
export async function adminRequest({ env, store, secure, cookies, get, body, cursor, ip }) {
  const name = secure ? '__Host-cd_admin' : 'cd_admin'
  const cookie = (value, seconds) =>
    name +
    '=' +
    value +
    '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
    seconds +
    (secure ? '; Secure' : '')
  const fail = (status, error) => ({ status, data: { error } })
  const username = env.ADMIN_USERNAME
  const password = env.ADMIN_PASSWORD_HASH
  if (!username || !/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(password || ''))
    return fail(503, 'Admin access is not configured on this server.')
  const key = (token) => hash(JSON.stringify([username, password, token]))
  const token = cookies[name]
  if (!get && body?.action === 'logout') {
    if (token) await store.revokeAdmin(key(token))
    return { data: { ok: true }, cookie: cookie('', 0) }
  }
  if (!get) {
    if (!(await store.limit('admin:' + ip, 5, 60)) || !(await store.limit('admin-global', 25, 60)))
      return fail(429, 'Too many attempts. Try again in one minute.')
    const [salt, expected] = password.split(':')
    if (typeof body?.password !== 'string' || body.password.length > 256)
      return fail(400, 'Enter a username and password.')
    const result = await derive(body.password, salt, 32, { N: 32768, maxmem: 64 * 1024 * 1024 })
    if (!timingSafeEqual(result, Buffer.from(expected, 'hex')) || body.username !== username)
      return fail(401, 'Incorrect username or password.')
    const sid = random()
    if (token) await store.revokeAdmin(key(token))
    await store.startAdmin(key(sid), ttl)
    return { data: { ok: true }, cookie: cookie(sid, ttl) }
  }
  if (!token || !(await store.checkAdmin(key(token)))) return fail(401, 'Sign in to continue.')
  if (!/^\d{1,20}$/.test(cursor)) return fail(400, 'Invalid cursor.')
  const { rows, next } = await store.directory(cursor)
  const now = Date.now()
  return {
    data: {
      now,
      next,
      users: rows.map(([id, login, registered, connectedAt, seen, connected, active]) => ({
        id: String(id),
        login,
        registered: Number(registered) || null,
        connectedAt: Number(connectedAt) || null,
        seen: Number(seen) || null,
        connected: !!Number(connected),
        live: !!Number(active) && Number(seen) > now - 120000,
      })),
    },
  }
}
