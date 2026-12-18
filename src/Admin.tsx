import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowUpRight, Github, LogOut, RefreshCw, Search, Users } from 'lucide-react'
import './admin.css'

type Account = {
  id: string
  login: string
  registered: number | null
  connectedAt: number | null
  seen: number | null
  connected: boolean
  live: boolean
}
type Snapshot = { users: Account[]; now: number }
const date = (v: number | null) =>
  v
    ? new Date(v).toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Unknown'
async function request(body?: object, cursor = '0') {
  const res = await fetch('/api/admin?cursor=' + cursor, {
    cache: 'no-store',
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  })
  const data = await res.json()
  if (!res.ok)
    throw Object.assign(new Error(data.error || 'Unable to load accounts.'), { status: res.status })
  return data
}
export default function Admin() {
  const [snapshot, setSnapshot] = useState<Snapshot>(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(true)
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('Registered'),
    [limit, setLimit] = useState(50)
  const locked = useRef(false)
  async function load(body?: object, logout = false) {
    if (locked.current) return
    locked.current = true
    setBusy(true)
    setError('')
    try {
      if (body) await request(body)
      if (logout) {
        setSnapshot(undefined)
        setFilter('Registered')
        setQuery('')
        return
      }
      const users = new Map<string, Account>()
      let cursor = '0',
        now = 0
      do {
        const page = await request(undefined, cursor)
        for (const u of page.users) users.set(u.id, u)
        cursor = page.next
        now = page.now
      } while (cursor !== '0')
      setSnapshot({
        now,
        users: [...users.values()].sort(
          (a, b) =>
            Number(b.live) - Number(a.live) ||
            (b.seen || 0) - (a.seen || 0) ||
            a.login.localeCompare(b.login),
        ),
      })
    } catch (e) {
      const err = e as Error & { status?: number }
      if (err.status === 401 || err.status === 503) setSnapshot(undefined)
      if (err.status !== 401 || body || snapshot)
        setError(err.status ? err.message : 'Unable to reach the admin service. Please retry.')
    } finally {
      locked.current = false
      setBusy(false)
    }
  }
  const signedIn = !!snapshot
  useEffect(() => {
    document.title = 'Admin | contriDeck'
    void load()
  }, [])
  useEffect(() => {
    if (!signedIn) return
    const refresh = () => {
      if (!document.hidden) void load()
    }
    const timer = setInterval(refresh, 30000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [signedIn])
  const brand = (
    <a href="/" className="admBrand">
      <img src="/deck.svg" width="32" height="32" alt="" />
      contriDeck
    </a>
  )
  if (!snapshot)
    return (
      <div className="adm admLogin">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            void load(Object.fromEntries(new FormData(form)))
            form.reset()
          }}
        >
          {brand}
          <h1>Admin sign in</h1>
          <label>
            Username
            <input name="username" autoComplete="username" required />
          </label>
          <label>
            Password
            <input type="password" maxLength={256} name="password" autoComplete="current-password" required />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="btn" disabled={busy}>
            {busy ? 'Checking access…' : 'Sign in'}
          </button>
        </form>
      </div>
    )
  const { users, now } = snapshot
  const cards = [
    { name: 'Registered', Icon: Users, rows: users, info: 'All retained accounts' },
    { name: 'Live now', Icon: Activity, rows: users.filter((u) => u.live), info: 'Visible within 2 minutes' },
    {
      name: 'GitHub connected',
      Icon: Github,
      rows: users.filter((u) => u.connected),
      info: 'Connection on file',
    },
  ]
  const matches = (
    filter === 'Disconnected' ? users.filter((u) => !u.connected) : cards.find((c) => c.name === filter)!.rows
  ).filter((u) => (u.login + ' ' + u.id).toLowerCase().includes(query.trim().replace(/^@/, '').toLowerCase()))
  return (
    <div className="adm">
      <div className="admBar">
        {brand}
        <span>Admin</span>
        <button disabled={busy} onClick={() => load({ action: 'logout' }, true)}>
          <LogOut />
          Sign out
        </button>
      </div>
      <div className="admHead">
        <div>
          <h1>Account activity</h1>
          <p>Updated {new Date(now).toLocaleTimeString()} · Refreshes every 30 seconds</p>
        </div>
        <button className="btn" disabled={busy} onClick={() => load()}>
          <RefreshCw />
          {busy ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="admStats">
        {cards.map(({ name, Icon, rows, info }) => (
          <button
            key={name}
            aria-pressed={filter === name}
            onClick={() => {
              setFilter(name)
              setLimit(50)
            }}
          >
            <span>
              <Icon />
              {name}
            </span>
            <strong>{rows.length}</strong>
            <small>{info}</small>
          </button>
        ))}
      </div>
      <div className="admTools">
        <h2>
          Users <small>{matches.length}</small>
        </h2>
        <label>
          <Search />
          <input
            aria-label="Search users"
            placeholder="GitHub username or ID"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(50)
            }}
          />
        </label>
        <select
          aria-label="Filter users"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value)
            setLimit(50)
          }}
        >
          {[...cards.map((c) => c.name), 'Disconnected'].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="admList">
        <div className="admRow admLabels">
          <span>GitHub account</span>
          <span>Connection</span>
          <span>Registered</span>
          <span>Last sign-in</span>
          <span>Last seen</span>
        </div>
        {matches.slice(0, limit).map((u) => (
          <div className="admRow" key={u.id}>
            <div>
              <a href={'https://github.com/' + encodeURIComponent(u.login)} target="_blank" rel="noreferrer">
                @{u.login} <ArrowUpRight />
              </a>
              <small>ID {u.id}</small>
            </div>
            <span data-label="GitHub">{u.connected ? 'Connected' : 'Disconnected'}</span>
            <span data-label="Registered">{date(u.registered)}</span>
            <span data-label="Last sign-in">{date(u.connectedAt)}</span>
            <span data-label="Last seen">
              {u.live ? <b title={date(u.seen)}>● Live now</b> : date(u.seen)}
            </span>
          </div>
        ))}
        {!matches.length && (
          <p>{users.length ? 'No users match these filters.' : 'No accounts registered yet.'}</p>
        )}
        {matches.length > limit && (
          <button className="btn" onClick={() => setLimit(limit + 50)}>
            Show more
          </button>
        )}
      </div>
      <p>
        Only signed-in workspaces count toward live activity. Dates use your local time. Older accounts may
        have missing dates.
      </p>
    </div>
  )
}
