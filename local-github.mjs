import { execFile } from 'node:child_process'
import { randomBytes, timingSafeEqual } from 'node:crypto'

// No shell, token extraction, arbitrary endpoints or commands from the browser.
export function cliRequest(path, payload) {
  const graphql = path === '/graphql'
  if (
    graphql
      ? !/^query\s*\(/.test(payload?.query?.trim())
      : !(path === '/user' || path.startsWith('/search/issues?')) || payload
  )
    throw Error('Unsupported GitHub operation')
  const args = [
    'api',
    '--hostname',
    'github.com',
    '--method',
    graphql ? 'POST' : 'GET',
    graphql ? 'graphql' : path,
  ]
  if (graphql) args.push('--input', '-')
  if (path === '/user') args.push('--jq', '{id,login}')
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.platform === 'win32' ? 'gh.exe' : 'gh',
      args,
      {
        windowsHide: true,
        timeout: 30000,
        maxBuffer: 32 * 1024 * 1024,
        env: {
          ...process.env,
          GH_PROMPT_DISABLED: '1',
          GH_NO_UPDATE_NOTIFIER: '1',
          NO_COLOR: '1',
          GH_DEBUG: '',
        },
      },
      (err, stdout, stderr) => {
        let body
        try {
          body = JSON.parse(stdout)
        } catch {}
        if (/rate limit/i.test(stderr) || body?.errors?.some((e) => e.type === 'RATE_LIMITED'))
          return reject(
            Object.assign(Error('GitHub API quota reached. Try later.'), { retryAt: Date.now() + 60000 }),
          )
        if (err && !(graphql && Array.isArray(body?.errors) && body?.data)) {
          const message =
            err.code === 'ENOENT'
              ? 'Install GitHub CLI and run gh auth login.'
              : /401|auth login|not logged|authentication required|bad credentials/i.test(stderr)
                ? 'Run gh auth login for github.com in a terminal, then retry.'
                : 'GitHub CLI could not reach GitHub. Check your network and run gh auth status.'
          return reject(Error(message))
        }
        if (!body) return reject(Error('Invalid GitHub response.'))
        resolve(body)
      },
    )
    child.stdin.on('error', () => {})
    child.stdin.end(graphql ? JSON.stringify(payload) : undefined)
  })
}

export function localLogin(request = cliRequest, announce = () => {}) {
  let code, expires, used
  function renew() {
    code = randomBytes(16).toString('hex')
    expires = Date.now() + 10 * 60_000
    used = false
    announce(code)
    return code
  }
  async function identity() {
    const { id, login } = await request('/user')
    if (!Number.isSafeInteger(id) || id <= 0 || !/^[a-z\d][a-z\d-]{0,38}$/i.test(login))
      throw Error('Invalid GitHub identity.')
    return { id, login }
  }
  return {
    request,
    renew,
    identity,
    async pair(input) {
      if (
        used ||
        !code ||
        Date.now() >= expires ||
        typeof input !== 'string' ||
        !/^[a-f0-9]{32}$/.test(input) ||
        !timingSafeEqual(Buffer.from(code), Buffer.from(input))
      )
        return null
      used = true
      try {
        return await identity()
      } catch (err) {
        used = false
        throw err
      }
    },
  }
}
