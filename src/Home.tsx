import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Github,
  ShieldCheck,
  Search,
  Menu,
  PanelLeft,
  ChevronRight,
  Bell,
  RefreshCw,
} from 'lucide-react'
import { Brand, nav, Overview, Modal } from './ui'
import { seed } from './demo'
import type { Props } from './types'
const sample = seed()
function Landscape() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!
    function draw() {
      const w = canvas.offsetWidth,
        h = canvas.offsetHeight,
        d = Math.min(2, devicePixelRatio)
      canvas.width = w * d
      canvas.height = h * d
      ctx.scale(d, d)
      const rand = (i: number) => Math.abs(Math.sin(i * 78.234) * 7543.42) % 1
      for (let i = 0; i < w * 0.34; i++) {
        const x = rand(i) * w,
          y = rand(i + 945) * h
        ctx.fillStyle = 'rgba(191,183,255,' + (0.14 + 0.58 * rand(i + 43)) + ')'
        const r = rand(i + 120) * 1.5 + 0.4
        ctx.fillRect(x, y, r, r)
      }
      for (let side = 0; side < 2; side++) {
        ctx.save()
        if (side) {
          ctx.translate(w, 0)
          ctx.scale(-1, 1)
        }
        const width = w * 0.53
        for (let j = 0; j < 62; j++) {
          ctx.beginPath()
          const z = j / 61
          for (let x = -1; x < width; x += 3) {
            const t = x / width,
              y =
                h *
                (0.48 +
                  0.48 * t +
                  0.45 * z +
                  0.09 * Math.sin(9 * t - 3 * z + side * 2) +
                  0.055 * Math.cos(16 * t + 4 * z + side * 2) -
                  0.09 * Math.exp(-((t - 0.21) ** 2) / 0.012))
            ctx.lineTo(x, y)
          }
          ctx.lineWidth = 0.8
          ctx.strokeStyle = 'rgba(151,126,255,' + (0.55 - 0.46 * z) + ')'
          ctx.stroke()
        }
        ctx.restore()
      }
    }
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [])
  return <canvas aria-hidden ref={ref} />
}
const info: Record<string, [string, string][]> = {
  privacy: [
    [
      'GitHub access',
      'contriDeck requests public data only. It reads contributions and never posts, merges or claims work. GitHub credentials are encrypted on the server.',
    ],
    [
      'Your workspace',
      'Signed-in preferences, notes and contribution snapshots live on this server. Demo and public-profile preferences stay in this browser. Public lookup sends the username to GitHub. No AI service receives your work.',
    ],
    [
      'Your controls',
      'Export or delete your account in Settings. Disconnect removes stored credentials. Revoke the app in GitHub Settings to withdraw authorization.',
    ],
  ],
  terms: [
    [
      'Using contriDeck',
      'Review source evidence on GitHub before acting. Imports can be incomplete and automated suggestions can miss context. Respect project policies and GitHub usage limits.',
    ],
    [
      'Your data',
      'Keep private notes free of secrets. You are responsible for material you export or share. This development release comes without a service guarantee.',
    ],
  ],
  help: [
    [
      'Getting started',
      'Explore the sample workspace or look up a public username. With GitHub connected, the first import starts automatically.',
    ],
    [
      'Working through the inbox',
      'Open any contribution for review evidence and private notes. Pin important work or snooze until tomorrow. Use Ctrl or ⌘ + K to search.',
    ],
    [
      'Connecting GitHub',
      'On Windows, start contriDeck using its launcher and connect with your current GitHub CLI account. Vercel installations use browser sign-in with a GitHub OAuth app. See docs/vercel.md.',
    ],
  ],
  changelog: [
    [
      '0.1 · First development release',
      'Cross-repository tracking, evidence-based triage, private reminders, issue discovery, analytics and GSoC preparation.',
    ],
  ],
}
const launchCode = new URLSearchParams(location.hash.slice(1)).get('pair') || ''
if (launchCode) history.replaceState({}, '', location.pathname + location.search)
export default function Home({
  configured,
  user,
  desktop,
}: {
  configured: boolean
  user?: string
  desktop: boolean
}) {
  const [code, setCode] = useState(launchCode)
  const [busy, setBusy] = useState(false)
  const [message, report] = useState('')
  async function pair() {
    if (busy) return
    setBusy(true)
    report('')
    try {
      const r = await fetch('/api/pair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      })
      const data = await r.json()
      if (!r.ok) throw Error(data.error || 'Connection failed.')
      location.assign('/app')
    } catch (err) {
      report((err as Error).message)
      setBusy(false)
      set('setup')
    }
  }
  const [modal, set] = useState(
      location.search.includes('error=') ? 'error' : location.search.includes('pair=1') ? 'setup' : '',
    ),
    [menu, toggle] = useState(false)
  const route = location.pathname.slice(1),
    go = (s: string) => location.assign('/demo/' + s)
  const p: Props = {
    page: 'overview',
    login: 'alex',
    demo: true,
    go,
    prefs: {},
    items: sample,
    save: () => {},
    open: (i) => go('?item=' + i.id),
  }
  const connect = () =>
    user
      ? location.assign('/app')
      : desktop && code
        ? void pair()
        : configured
          ? location.assign('/auth/github')
          : set('setup')
  const lookup = (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        location.assign('/public/' + new FormData(e.currentTarget).get('login'))
      }}
    >
      <label htmlFor="login">Look up a public GitHub profile</label>
      <div className="row">
        <input id="login" required name="login" pattern="[a-zA-Z0-9\-]{1,39}" placeholder="GitHub username" />
        <button className="btn primary">
          Import <ArrowRight />
        </button>
      </div>
      <small>Read-only preview. Personal preferences stay in this browser.</small>
    </form>
  )
  return (
    <div className="home">
      <header>
        <Brand />
        <nav className={menu ? 'show' : ''}>
          <a href="/#features">Features</a>
          <a href="/demo">Live demo</a>
          <a href="/changelog">Changelog</a>
          <a href="/help">Help</a>
        </nav>
        <button className="btn" onClick={connect}>
          <Github />
          {user ? 'Workspace' : 'Sign in'}
          <ArrowUpRight />
        </button>
        <button className="mobile icon" aria-label="Navigation" onClick={() => toggle(!menu)}>
          <Menu />
        </button>
      </header>
      {info[route] ? (
        <article>
          <h1>{route[0].toUpperCase() + route.slice(1)}</h1>
          {info[route].map(([a, b]) => (
            <section key={a}>
              <h2>{a}</h2>
              <p>{b}</p>
            </section>
          ))}
          <a className="btn" href="/demo">
            Explore demo <ArrowRight />
          </a>
        </article>
      ) : (
        <>
          <div className="hero">
            <Landscape />
            <div className="pitch">
              <h1>
                Your open source work,
                <br />
                <em>all in one place.</em>
              </h1>
              <p>
                Track pull requests, triage feedback, and discover your next contribution across every GitHub
                repository.
              </p>
              <div className="row ctas">
                <button className="btn primary" onClick={connect}>
                  <Github />
                  {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect with GitHub'}
                </button>
                <a href="/demo" className="btn">
                  Explore demo <ArrowRight />
                </a>
              </div>
              <button className="lookup" onClick={() => set('lookup')}>
                <Search size={14} /> Look up a public profile
              </button>
            </div>
          </div>
          <div className="frame">
            <div className="preview workspace">
              <aside>
                <Brand />
                {nav.slice(0, 9).map(([s, l, Icon], i) => (
                  <div key={s}>
                    {[0, 5].includes(i) && <label>{i ? 'Intelligence' : 'Workspace'}</label>}
                    <a href={'/demo/' + s} className={i ? '' : 'selected'}>
                      <Icon />
                      {l}
                      {i === 1 && <span className="count">5</span>}
                    </a>
                  </div>
                ))}
              </aside>
              <main>
                <div className="top">
                  <PanelLeft />
                  Workspace <ChevronRight /> <b>Overview</b>
                  <span className="spacer" />
                  <span className="badge">Demo data</span>
                  <Search />
                  <Bell />
                  <span className="avatar">AM</span>
                </div>
                <div className="content">
                  <div className="heading">
                    <h2>Overview</h2>
                    <span className="spacer" />
                    <span className="muted row">
                      <RefreshCw /> Sample workspace
                    </span>
                  </div>
                  <Overview {...p} />
                </div>
              </main>
            </div>
          </div>
          <section id="features">
            <h2>A clearer view of your contributions</h2>
            <div className="features">
              {[1, 2, 4, 5, 6, 9].map((n, j) => {
                const [s, l, Icon] = nav[n]
                return (
                  <a key={s} href={'/demo/' + s}>
                    <Icon className="accent" />
                    <h3>{l}</h3>
                    <p>
                      {
                        [
                          'See what needs a reply, a fix or a follow-up.',
                          'Keep review decisions, checks and conflicts distinct.',
                          'Follow the projects you care about and keep private notes.',
                          'Search public issues and save promising work.',
                          'Compare outcomes across repositories and time periods.',
                          'Track organization research, milestones and proposal notes.',
                        ][j]
                      }
                    </p>
                  </a>
                )
              })}
            </div>
            <p className="row">
              <ShieldCheck /> Public contributions only. No automated posting. Export or delete your data at
              any time.
            </p>
          </section>
        </>
      )}
      <footer>
        <Brand />
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/help">Help</a>
      </footer>
      {modal && (
        <Modal close={() => set('')}>
          <h2>
            {modal === 'lookup'
              ? 'Public preview'
              : modal === 'error'
                ? 'Sign-in failed'
                : 'Connect with GitHub'}
          </h2>
          {modal !== 'lookup' && desktop && (
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault()
                void pair()
              }}
            >
              <p>
                Use the GitHub CLI account on this PC to sync public contributions. Enter the one-time pairing
                code from the contriDeck terminal.
              </p>
              <input
                required
                autoComplete="off"
                aria-label="Pairing code"
                placeholder="One-time pairing code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              {message && (
                <div role="alert" className="notice">
                  {message}
                </div>
              )}
              <button className="btn primary" disabled={busy}>
                <Github />
                {busy ? 'Connecting…' : 'Connect with GitHub CLI'}
              </button>
            </form>
          )}
          {modal !== 'lookup' && !desktop && (
            <p>
              {configured
                ? 'Authorization did not finish. Try signing in again.'
                : 'GitHub sign-in is not configured for this domain. See docs/vercel.md for hosted setup or docs/setup.md for local setup. You can still import public contributions or explore the demo.'}
            </p>
          )}
          {lookup}
          <a href="/demo" className="btn">
            Explore demo <ArrowRight />
          </a>
        </Modal>
      )}
    </div>
  )
}
