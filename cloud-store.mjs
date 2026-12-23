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
    startAdmin: (key, ttl) => command('SET', 'cd:v1:admin:' + key, '1', 'EX', ttl),
    revokeAdmin: (key) => command('DEL', 'cd:v1:admin:' + key),
    checkAdmin: (key) => command('GET', 'cd:v1:admin:' + key),
    touch: (id, digest) =>
      command(
        'EVAL',
        guard +
          "if tonumber(redis.call('HGET',KEYS[1],'until') or 0)<=tonumber(ARGV[2]) then return 0 end; redis.call('HSET',KEYS[1],'seen',ARGV[2]); return 1",
        1,
        user(id),
        digest,
        Date.now(),
      ),
    async directory(cursor) {
      const [next, keys] = await command('SCAN', cursor, 'MATCH', user('*'), 'COUNT', 200)
      if (!keys.length) return { next: String(next), rows: [] }
      // Project only account metadata. Never load snapshots, secrets or notes into the directory.
      const rows = await command(
        'EVAL',
        `
        local rows={}
        for i,k in ipairs(KEYS) do
          local a=redis.call('HMGET',k,'login','registered','connectedAt','seen','until')
          if a[1] then
            local valid=tonumber(a[5] or 0)>tonumber(ARGV[1])
            local linked=valid and redis.call('HEXISTS',k,'credential') or 0
            table.insert(rows,{string.match(k,'%d+$'),a[1],a[2] or '',a[3] or '',a[4] or '',linked,valid and redis.call('HEXISTS',k,'session') or 0})
          end
        end
        return rows`,
        keys.length,
        ...keys,
        Date.now(),
      )
      return { next: String(next), rows }
    },
    async limit(key, n, seconds) {
      const result = await command('SET', 'cd:v1:limit:' + key, '1', 'EX', seconds, 'NX')
      if (result) return true
      return n > 1 && (await command('INCR', 'cd:v1:limit:' + key)) <= n
    },
    issue: (key) => command('SET', 'cd:v1:state:' + key, 'ok', 'EX', 600),
    consume: (key) => command('GETDEL', 'cd:v1:state:' + key),
    async login(id, fields) {
      await command(
        'EVAL',
        `
        if redis.call('EXISTS',KEYS[1])==0 then redis.call('HSET',KEYS[1],'registered',ARGV[1]) end
        redis.call('HSET',KEYS[1], 'seen',ARGV[1], 'connectedAt',ARGV[1],unpack(ARGV,2))
        return 1`,
        1,
        user(id),
        Date.now(),
        ...Object.entries(fields).flat(),
      )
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
        'failures',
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
