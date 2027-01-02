import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Bell,
  Map as TourIcon,
  ChevronRight,
  PanelLeft,
  RefreshCw,
  Search,
  Bookmark,
  BookMarked,
  X,
  Settings,
  LogOut,
  Sun,
  Github,
  Keyboard,
  ArrowLeft,
} from 'lucide-react'
import './style.css'
import Home from './Home'
import { Brand, Modal, nav, Overview, Timeline, queue } from './ui'
import Health, { centers } from './Health'
import Lists from './Lists'
import Detail from './Detail'
import Journey from './Journey'
import Analytics from './Analytics'
import Repos from './Repos'
import Organizations from './Organizations'
import './focus.css'
import { Tour } from './Tour'
import { seed } from './demo'
import { ago, days } from './engine'
import { readPrefs } from './prefs'
import type { Item, Prefs } from './types'

type Session = {
  cloud?: boolean
  needsSync?: boolean
  desktop?: boolean
  user?: { login: string; id: number; avatar?: string }
  configured?: boolean
  items?: Item[]
  preferences?: Prefs
  synced?: string
  syncing?: boolean
  warning?: string
}
async function api(path: string, data?: object, owner?: number) {
  const r = await fetch(
    '/api/' + path,
    data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Workspace-Id': String(owner ?? '') },
          body: JSON.stringify(data),
        }
      : {},
  )
  if (!r.headers.get('content-type')?.includes('json'))
    throw Error('Start the contriDeck server to access GitHub.')
  const obj = await r.json()
  if (!r.ok) throw Object.assign(Error(obj.error || 'Unable to connect.'), { status: r.status })
  return obj
}
const [, mode, arg] = location.pathname.split('/'),
  demo = mode === 'demo',
  guest = mode === 'public',
  local = guest || demo
const root = guest ? '/public/' + arg : '/' + mode,
  key = 'deck:' + root
const epoch = demo ? Number(localStorage.getItem('deck-seed')) || Date.now() : 0
if (demo) localStorage.setItem('deck-seed', String(epoch))
const sample = demo ? seed(epoch) : []
function App() {
  const [s, session] = useState<Session>({}),
    [error, fail] = useState(''),
    [loaded, ready] = useState(local)
  const [prefs, setPrefs] = useState<Prefs>(() => (local ? readPrefs(localStorage.getItem(key)) : {}))
  const current = useRef(prefs),
    saves = useRef(Promise.resolve()),
    syncLock = useRef(false),
    identity = useRef<number>(undefined)
  const [dialog, setDialog] = useState(''),
    [mobile, setMobile] = useState(false),
    [url, route] = useState(location.href)
  const [tour, setTour] = useState(false)
  const tourKey = 'contrideck:tour:' + (demo ? 'demo' : guest ? 'public' : 'user:' + s.user?.id)
  const offered = useRef(false)
  function startTour() {
    setDialog('')
    setMobile(false)
    setTour(true)
  }
  function endTour() {
    setTour(false)
    try {
      localStorage.setItem(tourKey, 'done')
    } catch {
      /* Storage may be disabled. */
    }
  }
  const recent = useRef<string[]>([])
  const [temp, setTemp] = useState<Item>(),
    [, tick] = useState(0),
    [search, setSearch] = useState('')
  useEffect(() => {
    const id = s.user?.id
    if (!id || mode !== 'app') return
    const ping = () => {
      if (document.visibilityState === 'visible') void api('presence', {}, id).catch(() => {})
    }
    ping()
    const timer = setInterval(ping, 45000)
    document.addEventListener('visibilitychange', ping)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [s.user?.id])
  const login = guest ? arg || '' : demo ? 'alex' : s.user?.login || ''
  const update = (initial = false, skipSync = false) => {
    if (syncLock.current || cloudBusy.current) return
    syncLock.current = true
    if (guest) session((prev) => ({ ...prev, syncing: true }))
    api(guest ? 'public?login=' + encodeURIComponent(arg) : 'session')
      .catch(async (error) => {
        if (!guest || (error.status !== 502 && !(error instanceof TypeError))) throw error
        const { syncGithub } = await import('../github.mjs')
        return syncGithub({ login: arg })
      })
      .then((data: Session) => {
        if (initial && mode === 'app') {
          current.current = data.preferences || {}
          setPrefs(current.current)
          identity.current = data.user?.id
          if (data.user && !data.preferences?.goal) setDialog('welcome')
        }
        if (!initial && !local && data.user?.id !== identity.current) {
          location.reload()
          return
        }
        session(guest ? { ...data, synced: new Date().toISOString() } : data)
        if (
          !skipSync &&
          mode === 'app' &&
          data.cloud &&
          data.user &&
          data.needsSync &&
          document.visibilityState === 'visible'
        )
          void syncCloud(data.user.id)
      })
      .catch((e) => {
        fail(e.message)
        session((prev) => ({ ...prev, syncing: false }))
      })
      .finally(() => {
        ready(true)
        syncLock.current = false
      })
  }
  useEffect(() => {
    if (!demo) update(true)
    const pop = () => {
      route(location.href)
      setDialog('')
      setMobile(false)
    }
    addEventListener('popstate', pop)
    const t = setInterval(() => tick((v) => v + 1), 60000)
    return () => {
      removeEventListener('popstate', pop)
      clearInterval(t)
    }
  }, [])
  useEffect(() => {
    if (guest) {
      const timer = setInterval(() => {
        if (document.visibilityState === 'visible') update()
      }, 30 * 60_000)
      return () => clearInterval(timer)
    }
    if (mode !== 'app' || !s.user) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') update()
    }
    const t = setInterval(onVisible, s.syncing ? 2000 : s.cloud ? 300000 : 30000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [s.syncing, s.user?.id, s.cloud])
  function save(patch: Partial<Prefs>) {
    const next = { ...current.current, ...patch }
    current.current = next
    setPrefs(next)
    if (local) {
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        fail('Browser storage full. Changes are temporary.')
      }
      return
    }
    saves.current = saves.current
      .then(async () => {
        await api('preferences', next, s.user?.id)
      })
      .catch((e) => fail('Changes not saved. ' + e.message))
  }
  const cloudBusy = useRef(false)
  async function syncCloud(id: number) {
    if (cloudBusy.current) return
    cloudBusy.current = true
    session((prev) => ({ ...prev, syncing: true }))
    try {
      await api('sync', {}, id)
    } catch (e) {
      fail((e as Error).message)
    } finally {
      cloudBusy.current = false
      session((prev) => ({ ...prev, syncing: false }))
      if (!syncLock.current) update(false, true)
    }
  }
  function refresh() {
    fail('')
    setDialog('')
    if (guest) update()
    else if (s.cloud && s.user) void syncCloud(s.user.id)
    else if (!demo)
      api('sync', {}, s.user?.id)
        .then(() => session((prev) => ({ ...prev, syncing: true })))
        .catch((e) => fail(e.message))
  }
  function go(to: string) {
    const next = root + '/' + to.replace(/^\/app\//, '')
    const same = next.split('?')[0] === location.pathname
    history.pushState({}, '', next)
    route(location.href)
    setDialog('')
    setMobile(false)
    if (!same) scrollTo(0, 0)
  }
  const path = new URL(url),
    page = path.pathname.slice(root.length + 1).split('/')[0] || 'overview',
    id = path.searchParams.get('item')
  const items = demo ? sample : s.items || [],
    all = [...items, ...(prefs.ideas ?? []), ...(prefs.saved ?? [])]
  const selected = id && (all.find((i) => i.id === id) || (temp?.id === id ? temp : undefined))
  function open(i: Item) {
    recent.current = [i.id, ...recent.current.filter((id) => id !== i.id)].slice(0, 5)
    setTemp(i)
    path.searchParams.set('item', i.id)
    go(page + path.search)
  }
  function close() {
    if (dialog) setDialog('')
    else if (id) {
      path.searchParams.delete('item')
      path.searchParams.delete('full')
      go(page + path.search)
    }
  }
  const props = { go, save, prefs, items, login, demo, page, open }
  const deadlines = (prefs.goals ?? []).filter(
    (g) => !g.done && g.date && Date.parse(g.date) < Date.now() + 7 * days,
  )
  const q = queue(props),
    unread = q.filter((i) => prefs.meta?.[i.id]?.read !== i.updated)
  const palette = () => {
    setSearch('')
    setDialog('search')
  }
  const theme = () =>
    save({ theme: document.querySelector('.workspace')?.matches('.light') ? 'dark' : 'light' })
  useEffect(() => {
    if (!mobile) return
    document.querySelector<HTMLElement>('aside .selected')?.focus()
    const desktop = matchMedia('(min-width:851px)')
    const reset = () => {
      if (desktop.matches) setMobile(false)
    }
    desktop.addEventListener('change', reset)
    return () => desktop.removeEventListener('change', reset)
  }, [mobile])
  const working = local || !!s.user
  useEffect(() => {
    if (!['app', 'demo', 'public'].includes(mode) || !loaded || !working || dialog || id || offered.current)
      return
    offered.current = true
    try {
      if (localStorage.getItem(tourKey)) return
    } catch {
      /* Offer once per page load. */
    }
    setTour(true)
  }, [loaded, working, dialog, id, tourKey])
  useEffect(() => {
    if (!working) return

    let g = 0
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable=true]'))
        return
      if (mobile) {
        if (e.key === 'Escape') setMobile(false)
        return
      }
      if (dialog || id || document.querySelector('dialog[open]')) return
      const k = e.key.toLowerCase()
      if ((e.metaKey || e.ctrlKey) && k === 'k') {
        e.preventDefault()
        palette()
        return
      }
      if (prefs.shortcuts === false || e.altKey || e.metaKey || e.ctrlKey) return
      if (k === '?') setDialog('help')
      if (k === 'g') {
        g = Date.now()
        return
      }
      const link = (
        { o: 'overview', i: 'inbox', p: 'pull-requests', r: 'repositories', a: 'analytics' } as Record<
          string,
          string
        >
      )[k]
      if (Date.now() - g < 1300 && link) {
        go(link)
        g = 0
        return
      }
      const rows = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-item]')),
        n = rows.findIndex((b) => b === document.activeElement)
      if (['j', 'k', 'arrowup', 'arrowdown'].includes(k) && rows.length) {
        e.preventDefault()
        rows[Math.max(0, Math.min(rows.length - 1, n + (k === 'j' || k === 'arrowdown' ? 1 : -1)))]?.focus()
      }
      if (n >= 0 && page === 'inbox' && (k === 'e' || k === 's')) {
        const i = all.find((i) => i.id === rows[n].dataset.item)
        if (i)
          save({
            meta: {
              ...prefs.meta,
              [i.id]: {
                ...prefs.meta?.[i.id],
                ...(k === 'e'
                  ? { archive: i.updated }
                  : { snooze: new Date(Date.now() + days).toISOString() }),
              },
            },
          })
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
  if (!['demo', 'app', 'public'].includes(mode))
    return <Home desktop={!!s.desktop} configured={!!s.configured} user={s.user?.login} />
  if (!loaded) return <div className="empty">Opening contriDeck…</div>
  if (!working)
    return (
      <div className="home">
        <article>
          <Brand />
          <h2>Sign in to open your workspace</h2>
          <p>
            {error || 'Track public contributions with private notes. contriDeck does not post to GitHub.'}
          </p>
          <a className="btn primary" href={s.desktop ? '/?pair=1' : s.configured ? '/auth/github' : '/help'}>
            {s.desktop || s.configured ? 'Connect with GitHub' : 'Setup guide'}
          </a>{' '}
          <a className="btn" href="/demo">
            Explore demo
          </a>
        </article>
      </div>
    )
  const label = centers.find(([k]) => k === page)?.[1] ?? (nav.find(([k]) => k === page)?.[1] || 'Overview')
  const commands: [string, () => void][] = [
    ...recent.current.flatMap((id): [string, () => void][] => {
      const item = all.find((i) => i.id === id)
      return item ? [[item.repo + ' #' + item.number + ' · ' + item.title, () => open(item)]] : []
    }),
    ['Start workspace tour', startTour],
    ...centers.map(([k, l]): [string, () => void] => [l, () => go(k)]),
    ...nav.map(([k, l]): [string, () => void] => [l, () => (k === 'help' ? setDialog('help') : go(k))]),
    [
      'Toggle theme',
      () => {
        theme()
        close()
      },
    ],
    ...(prefs.views ?? []).map((v): [string, () => void] => ['Saved · ' + v.name, () => go(v.url)]),
    ['Failing checks', () => go('pull-requests?filter=CI+failing')],
    ...[...new Set([...items.map((i) => i.repo), ...(prefs.follow ?? [])])].map((r): [string, () => void] => [
      r,
      () => go('repositories?repo=' + r),
    ]),
    ...all
      .filter((i) => !recent.current.includes(i.id))
      .map((i): [string, () => void] => [i.repo + ' #' + i.number + ' · ' + i.title, () => open(i)]),
  ]
  if (!demo)
    commands.unshift([
      'Sync now',
      () => {
        close()
        refresh()
      },
    ])
  const query = search.trim().toLowerCase()
  const group = (label: string) =>
    label.startsWith('Saved ·')
      ? 'Saved views'
      : label.includes(' #')
        ? 'Contributions'
        : label.includes('/')
          ? 'Repositories'
          : 'Navigation & commands'
  const matches = commands
    .filter(([l]) => l.toLowerCase().includes(query))
    .sort(([a], [b]) => Number(b.toLowerCase() === query) - Number(a.toLowerCase() === query))
    .slice(0, 50)
  const account = async (action: string) => {
    if (
      action !== 'logout' &&
      !confirm(
        action === 'delete'
          ? 'Permanently delete your contriDeck account and data?'
          : 'Disconnect GitHub and end all sessions? Stored notes and imports will remain.',
      )
    )
      return
    try {
      await saves.current
      await api(action, {}, s.user?.id)
      location.assign('/')
    } catch (e) {
      fail((e as Error).message)
    }
  }
  const side = (k: string, l: string, Icon: typeof Bell, count?: number) => (
    <button
      key={k}
      title={l}
      aria-label={l}
      aria-current={page === k ? 'page' : undefined}
      className={page === k || (k === 'health' && centers.some(([id]) => id === page)) ? 'selected' : ''}
      onClick={() => (k === 'help' ? setDialog('help') : go(k))}
    >
      <Icon />
      {l}
      {!!count && <span className="count">{count}</span>}
    </button>
  )
  const light =
    !prefs.theme ||
    prefs.theme === 'light' ||
    (prefs.theme === 'system' && matchMedia('(prefers-color-scheme:light)').matches)
  return (
    <div
      className={
        'workspace ' +
        (light ? 'light ' : '') +
        (prefs.collapsed ? 'collapsed ' : '') +
        (mobile ? 'expanded' : '')
      }
    >
      {mobile && <button aria-label="Close navigation" className="shade" onClick={() => setMobile(false)} />}
      <aside>
        <Brand />
        <div className="navScroll">
          {nav.filter(([k]) => !['settings', 'notifications', 'help'].includes(k)).map(([k, l, I]) => (
            <div key={k}>
              {['overview', 'pull-requests', 'discover', 'programs'].includes(k) && (
                <label>
                  {k === 'overview' ? 'Workspace' : k === 'pull-requests' ? 'Contributions' : k === 'discover' ? 'Explore' : 'Planning'}
                </label>
              )}
              {k === 'pull-requests' && side('health', 'PR health', centers[0][2])}
              {side(k, l, I, k === 'inbox' ? q.length : k === 'goals' ? deadlines.length : undefined)}
            </div>
          ))}
          {!!prefs.follow?.length && <label>Following</label>}
          {prefs.follow?.map((r) => (
            <button key={r} onClick={() => go('repositories?repo=' + r)}>
              <BookMarked />
              {r.split('/')[1]}
            </button>
          ))}
          {!!prefs.views?.length && <label>Saved views</label>}
          {prefs.views?.map(({ name, url }, n) => (
            <div className="row" key={n}>
              <button onClick={() => go(url)}>
                <Bookmark />
                {name}
              </button>
              <button
                aria-label="Remove view"
                className="icon"
                onClick={() => save({ views: prefs.views?.filter((_, j) => j !== n) })}
              >
                <X />
              </button>
            </div>
          ))}
        </div>
        <button title="Workspace tour" aria-label="Workspace tour" onClick={startTour}>
          <TourIcon />
          Workspace tour
        </button>
        {side('settings', 'Settings', Settings)}
        <div className="user row">
          <span className="avatar">{demo ? 'AM' : login[0]?.toUpperCase()}</span>
          <div className="grow">
            <strong>{demo ? 'Alex Morgan' : login}</strong>
            <small>{demo ? 'Demo workspace' : guest ? 'Public preview' : 'GitHub connected'}</small>
          </div>
          <a href="/" aria-label="Home">
            <ArrowLeft />
          </a>
        </div>
      </aside>
      <main inert={mobile} data-page={page}>
        <div className="top">
          <button
            className="icon"
            aria-label="Toggle navigation"
            onClick={() => (innerWidth <= 850 ? setMobile(!mobile) : save({ collapsed: !prefs.collapsed }))}
          >
            <PanelLeft />
          </button>
          <span className="desktop identity">{demo ? 'Demo' : guest ? 'Public profile' : login}</span>
          <ChevronRight className="desktop" />
          <b>
            {page === 'overview'
              ? label
              : ['pull-requests', 'issues', 'repositories'].includes(page)
                ? 'Contributions'
                : ['discover', 'organizations', 'analytics', 'activity', 'insights'].includes(page)
                  ? 'Explore'
                  : ['programs', 'goals', 'portfolio'].includes(page)
                    ? 'Planning'
                    : 'Workspace'}
          </b>
          <span className="spacer" />
          {!demo && (
            <button
              className="sync"
              title="Refresh GitHub data"
              aria-label="Refresh GitHub data"
              disabled={s.syncing}
              onClick={refresh}
            >
              <RefreshCw className={s.syncing ? 'spin' : ''} />
              <span>{s.syncing ? 'Syncing…' : s.synced ? 'Synced ' + ago(s.synced) : 'Sync now'}</span>
            </button>
          )}
          <button className="quick" onClick={palette} aria-label="Search">
            <Search />
            <span>Search workspace</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button className="icon" aria-label="Notifications" onClick={() => go('notifications')}>
            <Bell />
            {(unread.length > 0 || deadlines.length > 0) && <i />}
          </button>
          <button aria-label="Account settings" onClick={() => setDialog('account')}>
            {s.user ? (
              <img className="avatar" alt={login} src={s.user.avatar} />
            ) : (
              <span className="avatar">{demo ? 'AM' : login[0]?.toUpperCase()}</span>
            )}
          </button>
        </div>
        <div className="content" key={page}>
          <div className="heading">
            <div className="pageName">
              <h2>
                {page === 'overview' ? (demo ? 'Your contributions' : 'Contributions by @' + login) : label}
              </h2>
            </div>
            <span className="spacer" />
            {page === 'overview' && (
              <small>
                {new Date().toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' })}
              </small>
            )}
          </div>
          {error && (
            <div role="alert" className="notice row">
              {error}
              <button aria-label="Dismiss" onClick={() => fail('')}>
                <X />
              </button>
            </div>
          )}
          {s.warning && <div className="notice">{s.warning}</div>}
          {['notifications', 'overview'].includes(page) &&
            deadlines.slice(0, page === 'overview' ? 1 : undefined).map((g, n) => (
              <button key={n} className="notice" onClick={() => go('goals')}>
                {g.date} · {g.title} · View goal
              </button>
            ))}
          {guest && (
            <small>
              Read-only public import · Notes and settings stay in this browser. Coverage may be incomplete.
            </small>
          )}
          {!items.length && s.syncing ? (
            <div className="empty">Importing public contributions from GitHub…</div>
          ) : centers.some(([id]) => id === page) ? (
            <Health {...props} search={path.search} />
          ) : ['inbox', 'issues', 'pull-requests', 'notifications'].includes(page) ? (
            <Lists {...props} />
          ) : ['repositories', 'discover'].includes(page) ? (
            <Repos key={page === 'discover' ? location.search.split('&item=')[0] : page} {...props} />
          ) : page === 'organizations' ? (
            <Organizations {...props} search={path.search} />
          ) : ['analytics', 'insights'].includes(page) ? (
            <Analytics {...props} />
          ) : page === 'activity' ? (
            <div className="panel">
              <Timeline {...props} />
            </div>
          ) : ['programs', 'portfolio', 'goals'].includes(page) ? (
            <Journey {...props} />
          ) : page === 'settings' ? (
            <div className="settings stack">
              <h3>Account</h3>
              <div className="row">
                <Github />
                <strong>{demo ? 'Alex Morgan' : login}</strong>
                <small>{guest ? 'Public profile' : demo ? 'Demo workspace' : 'GitHub connected'}</small>
              </div>
              <h3>
                <Sun />
                Appearance
              </h3>
              <select
                aria-label="Theme"
                value={prefs.theme || 'light'}
                onChange={(e) => save({ theme: e.target.value })}
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
                <option value="system">System</option>
              </select>
              <h3>Workspace tour</h3>
              <button className="btn" onClick={startTour}>
                <TourIcon />
                Start guided tour
              </button>
              <h3>Keyboard shortcuts</h3>
              <label>
                <input
                  type="checkbox"
                  checked={prefs.shortcuts !== false}
                  onChange={(e) => save({ shortcuts: e.target.checked })}
                />{' '}
                Single-key shortcuts
              </label>
              <button className="btn" onClick={() => setDialog('help')}>
                <Keyboard />
                Keyboard shortcuts
              </button>
              <h3>
                <Github />
                GitHub connection
              </h3>
              <p>
                {local
                  ? demo
                    ? 'Synthetic sample data. Changes stay in this browser.'
                    : 'Read-only public lookup. Your preferences are stored in this browser.'
                  : 'Signed in as ' +
                    login +
                    (s.desktop
                      ? '. Connected via GitHub CLI on this PC. Disconnect ends the local session and keeps your notes. GitHub CLI remains signed in.'
                      : '. Only public work is imported. Disconnecting removes credentials and preserves your workspace. To revoke access, visit GitHub settings.')}
              </p>
              {!demo && (
                <button className="btn" disabled={s.syncing} onClick={refresh}>
                  Refresh contributions
                </button>
              )}
              <h3>Data & privacy</h3>
              {local ? (
                <div className="row wrap">
                  <a className="btn" href="/">
                    Return home
                  </a>
                  <button
                    className="btn"
                    onClick={() => {
                      if (confirm('Clear this local workspace?')) {
                        localStorage.removeItem(key)
                        if (demo) localStorage.removeItem('deck-seed')
                        location.reload()
                      }
                    }}
                  >
                    Reset local data
                  </button>
                </div>
              ) : (
                <div className="row wrap">
                  <a className="btn" href="/api/export" download="contrideck.json">
                    Export data
                  </a>
                  <button className="btn" onClick={() => account('logout')}>
                    <LogOut />
                    Sign out
                  </button>
                  <button className="btn" onClick={() => account('disconnect')}>
                    Disconnect
                  </button>
                </div>
              )}
              <h3>Workspace preferences</h3>
              <button className="btn" onClick={() => setDialog('welcome')}>
                Workspace goals
              </button>
              {!local && (
                <section className="danger">
                  <h3>Delete account</h3>
                  <p>Permanent removal of your account and stored workspace data.</p>
                  <button className="btn red danger" onClick={() => account('delete')}>
                    Delete account
                  </button>
                </section>
              )}
            </div>
          ) : (
            <Overview {...props} />
          )}
        </div>
      </main>
      {tour && <Tour close={endTour} light={light} />}
      {selected && (
        <Modal wide close={close}>
          <button
            className="fullToggle"
            onClick={() => {
              if (path.searchParams.has('full')) path.searchParams.delete('full')
              else path.searchParams.set('full', '1')
              go(page + path.search)
            }}
            aria-pressed={path.searchParams.has('full')}
          >
            {path.searchParams.has('full') ? 'Show panel' : 'Full view'}
          </button>
          <Detail key={selected.id} {...props} close={close} item={selected} />
        </Modal>
      )}
      {dialog === 'account' && (
        <Modal close={close}>
          <div className="stack">
            <h3>{demo ? 'Alex Morgan' : login}</h3>
            <small>{demo ? 'Demo workspace' : guest ? 'Public preview' : 'GitHub connected'}</small>
            <button onClick={theme}>
              <Sun />
              Use {light ? 'dark' : 'light'} theme
            </button>
            <button onClick={() => go('settings')}>
              <Settings />
              Settings
            </button>
            {!local && (
              <>
                <button onClick={() => account('disconnect')}>Disconnect GitHub</button>
                <button onClick={() => account('logout')}>Sign out</button>
              </>
            )}
            <a href="/">Return home</a>
          </div>
        </Modal>
      )}
      {dialog === 'search' && (
        <Modal close={close}>
          <div
            className="stack palette"
            onKeyDown={(e) => {
              const list = [...e.currentTarget.querySelectorAll<HTMLElement>('input,button')],
                idx = list.indexOf(document.activeElement as HTMLElement)
              if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
                e.preventDefault()
                list[(idx + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
              }
            }}
          >
            <input
              autoFocus
              aria-label="Search workspace"
              placeholder="Search contributions, repositories or commands…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') matches[0]?.[1]()
              }}
            />
            {matches.map(([l, run], i) => (
              <div key={i}>
                {(!i || group(matches[i - 1][0]) !== group(l)) && <small>{group(l)}</small>}
                <button onClick={run}>{l}</button>
              </div>
            ))}
            {!matches.length && <p>No matches. Try a repository or PR number.</p>}
            <small>↑ ↓ Navigate · Enter Open · Esc Close</small>
          </div>
        </Modal>
      )}
      {dialog === 'help' && (
        <Modal close={close}>
          <h2>Keyboard shortcuts</h2>
          {[
            'Ctrl / Cmd + K · Search workspace',
            'G then O / I / P / R / A · Overview, inbox, PRs, repositories or analytics',
            '↑ / ↓ or J / K · Move through contributions',
            'Enter · Open focused item',
            'E / S · Archive or snooze in inbox',
            'Esc · Close dialog',
            '? · Show shortcuts',
          ].map((t) => (
            <p key={t}>{t}</p>
          ))}
        </Modal>
      )}
      {dialog === 'welcome' && (
        <Modal close={close}>
          <h2>Make contriDeck yours</h2>
          <p>
            We import public contributions in the background. Notes and reminders stay private to your
            workspace.
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              save({
                goal: String(f.get('goal')),
                follow: [...new Set([...(prefs.follow ?? []), ...f.getAll('repo').map(String)])],
              })
              close()
            }}
          >
            <label>Main goal</label>
            <select name="goal" defaultValue={prefs.goal}>
              {[
                'Open source',
                'GSoC preparation',
                'Mentorship',
                'Personal productivity',
                'Maintenance',
                'Portfolio',
              ].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
            <p>Follow projects now or later in Repositories.</p>
            {[...new Set(items.map((i) => i.repo))].slice(0, 8).map((r) => (
              <label key={r}>
                <input type="checkbox" name="repo" value={r} />
                {r}
              </label>
            ))}
            <button className="btn primary">Open workspace</button>
          </form>
        </Modal>
      )}
    </div>
  )
}
const appRoot = createRoot(document.getElementById('root')!)
if (mode === 'admin') void import('./Admin').then(({ default: Admin }) => appRoot.render(<Admin />))
else appRoot.render(<App />)
