// All writes made after a GitHub request recheck the current login atomically.
const guard = "if redis.call('HGET',KEYS[1],'session') ~= ARGV[1] then return 0 end; "
export function redisStore(env, request = fetch) {
  const endpoint = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN
  if (!endpoint?.startsWith('https://') || !token) return null
  async function command(...args) {
    const response = await request(endpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw Error('Store unavailable')
    const data = await response.json()
    if (data.error) throw Error('Store rejected request')
    return data.result
  }
  const user = (id) => 'cd:v1:account:' + id
  return {
    async limit(key, n, seconds) {
      const result = await command('SET', 'cd:v1:limit:' + key, '1', 'EX', seconds, 'NX')
      if (result) return true
      return n > 1 && (await command('INCR', 'cd:v1:limit:' + key)) <= n
    },
    issue: (key) => command('SET', 'cd:v1:state:' + key, 'ok', 'EX', 600),
    consume: (key) => command('GETDEL', 'cd:v1:state:' + key),
    async login(id, fields) {
      await command('HSET', user(id), ...Object.entries(fields).flat())
    },
    async get(id, digest) {
      const fields = [
        'session',
        'until',
        'login',
        'credential',
        'preferences',
        'snapshot',
        'next',
        'warning',
        'busy',
      ]
      const values = await command('HMGET', user(id), ...fields)
      if (!values || values[0] !== digest || Number(values[1]) <= Date.now()) return null
      return Object.fromEntries(fields.map((name, i) => [name, values[i]]))
    },
    update(id, digest, fields) {
      return command(
        'EVAL',
        guard + "redis.call('HSET',KEYS[1],unpack(ARGV,2)); return 1",
        1,
        user(id),
        digest,
        ...Object.entries(fields).flat(),
      )
    },
    end(id, digest, erase) {
      return command(
        'EVAL',
        guard +
          (erase
            ? "return redis.call('DEL',KEYS[1])"
            : "return redis.call('HDEL',KEYS[1],'session','credential','until','busy')"),
        1,
        user(id),
        digest,
      )
    },
  }
}
