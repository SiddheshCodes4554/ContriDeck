import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'node:crypto'
const random = () => randomBytes(32).toString('base64url')
const hash = (value) => createHash('sha256').update(value).digest('base64url')
// Bind the encrypted access and refresh tokens to an immutable GitHub identity.
function seal(id, data, key) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(String(id)))
  return Buffer.concat([iv, cipher.update(JSON.stringify(data)), cipher.final(), cipher.getAuthTag()])
}
function open(id, blob, key) {
  const cipher = createDecipheriv('aes-256-gcm', key, blob.slice(0, 12))
  cipher.setAAD(Buffer.from(String(id)))
  cipher.setAuthTag(blob.slice(-16))
  return JSON.parse(Buffer.concat([cipher.update(blob.slice(12, -16)), cipher.final()]).toString())
}

function oauthClient(env, request) {
  const { AUTH_GITHUB_ID: client_id, AUTH_GITHUB_SECRET: client_secret } = env
  const key = Buffer.from(env.TOKEN_ENCRYPTION_KEY || '', 'base64')
  const enabled = Boolean(client_id && client_secret && key.length === 32)
  async function github(url, options) {
    const response = await request(url, {
      ...options,
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
      headers: { Accept: 'application/json', 'User-Agent': 'contriDeck', ...options.headers },
    })
    if (!response.ok) {
      throw Object.assign(new Error('GitHub authorization unavailable'), { status: response.status })
    }
    return response.json()
  }
  async function grant(params) {
    const data = await github('https://github.com/login/oauth/access_token', {
      method: 'POST',
      body: new URLSearchParams({ client_id, client_secret, ...params }),
    })
    if (
      !data.access_token ||
      (data.scope || '').split(/[, ]+/).some((scope) => scope && scope !== 'offline_access')
    ) {
      throw new Error('Unexpected authorization')
    }
    return {
      access: data.access_token,
      refresh: data.refresh_token,
      expires: data.expires_in ? Date.now() + data.expires_in * 1000 : null,
    }
  }
  function refresh(refresh_token) {
    return grant({ grant_type: 'refresh_token', refresh_token })
  }
  async function identity(access) {
    const { id, login } = await github('https://api.github.com/user', {
      headers: { Authorization: 'Bearer ' + access },
    })
    if (!Number.isSafeInteger(id) || !login) throw new Error('Invalid identity')
    return { id, login }
  }
  return { client_id, enabled, key, grant, refresh, identity }
}

export { random, hash, seal, open, oauthClient }
