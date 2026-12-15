import { useState, useEffect } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Github,
  Search,
  Menu,
  X,
  GitBranch,
  Play,
  Layers,
  Compass,
  BookMarked,
  Inbox,
  Target,
  ChartNoAxesCombined,
  GraduationCap,
  CircleHelp,
  Plus,
  CheckCircle2,
  GitPullRequest,
  Sparkles,
  Zap,
  Command,
} from 'lucide-react'
import { Brand, Modal } from './ui'
import NightSky from './NightSky'
import WorkspaceTour from './WorkspaceTour'
import './home.css'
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
    [menu, toggle] = useState(false),
    [scrolled, setScrolled] = useState(false),
    [progress, setProgress] = useState(0)
  const route = location.pathname.slice(1)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') toggle(false)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        set((prev) => (prev === 'lookup' ? '' : 'lookup'))
      }
    }
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24)
      const h = document.documentElement.scrollHeight - window.innerHeight
      setProgress(h > 0 ? Math.min(1, Math.max(0, y / h)) : 0)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    const hash = location.hash.slice(1)
    if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: 'instant' })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
    if (!nodes.length) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('in'))
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            io.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [route])
  const spotlight = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--cx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--cy', `${e.clientY - r.top}px`)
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
      <div
        className="scroll-progress"
        aria-hidden
        style={{ transform: `scaleX(${progress})` }}
      />
      <header className={`landing-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="landing-nav-inner">
          <Brand />
          <nav
            id="landing-links"
            aria-label="Main"
            className={menu ? 'show' : ''}
            onClick={() => toggle(false)}
          >
            <a href="/#product">Product</a>
            <a href="/#workflow">Workflow</a>
            <a href="/#features">Features</a>
            <a href="/#faq">FAQ</a>
            <a href="https://github.com/SiddheshCodes4554/ContriDeck" target="_blank" rel="noopener noreferrer">
              GitHub <ArrowUpRight />
            </a>
          </nav>
          <div className="nav-actions">
            <button
              type="button"
              className="cmd-trigger"
              onClick={() => set('lookup')}
              title="Look up public profile (Ctrl+K)"
            >
              <Search />
              <span>Lookup</span>
              <kbd>
                <Command />K
              </kbd>
            </button>
            <button className="btn login" onClick={connect} disabled={busy}>
              {user ? 'Workspace' : 'Sign in'} <ArrowUpRight />
            </button>
          </div>
          <button
            className="mobile icon"
            aria-label="Navigation"
            aria-expanded={menu}
            aria-controls="landing-links"
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {Object.hasOwn(info, route) ? (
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
        <main>
          <section className="hero" aria-labelledby="hero-title">
            <NightSky />
            <div className="hero-aurora" aria-hidden />
            <div className="pitch">
              <div className="kicker">
                <span className="kicker-dot" aria-hidden />
                <GitBranch /> Open source contribution tracker
              </div>
              <h1 id="hero-title">
                Every repo.
                <br />
                <em className="shimmer-text">One inbox.</em>
              </h1>
              <p>
                Track pull requests, catch failing checks, and see which reviews need a reply across all your
                GitHub projects.
              </p>
              <div className="row ctas">
                <button className="btn primary sheen" onClick={connect} disabled={busy}>
                  <Github />
                  {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect with GitHub'}
                </button>
                <a href="/demo" className="btn ghost-btn">
                  <Play />
                  Explore demo
                </a>
              </div>
              <div className="hero-meta">
                <button className="lookup" onClick={() => set('lookup')}>
                  <Search />
                  Look up a public profile
                  <ArrowRight />
                </button>
                <div className="hero-telemetry" aria-hidden>
                  <span className="telemetry-pill green">
                    <CheckCircle2 /> CI checks verified
                  </span>
                  <span className="telemetry-pill amber">
                    <GitPullRequest /> Review triage
                  </span>
                </div>
              </div>
            </div>
          </section>
          <WorkspaceTour />
          <section className="landing-section pipeline-section reveal" id="workflow">
            <div className="section-head">
              <div className="kicker">
                <Zap />
                Calm execution
              </div>
              <h2>
                From noisy notifications to <em>clarity.</em>
              </h2>
            </div>
            <div className="pipeline">
              <div className="pipeline-beam" aria-hidden />
              {[
                [
                  '01',
                  'Connect or preview',
                  'Pair with GitHub CLI, sign in with OAuth, or inspect any public @username without an account.',
                ],
                [
                  '02',
                  'Evidence-first triage',
                  'Automatically separate failing CI, merge conflicts, and review requests from PRs waiting on maintainers.',
                ],
                [
                  '03',
                  'Track & ship',
                  'Save private notes, snooze reminders, compare repository merge velocity, and plan GSoC proposals.',
                ],
              ].map(([step, title, desc], idx) => (
                <div
                  key={step}
                  className="pipeline-step"
                  style={{ '--delay': `${idx * 90}ms` } as React.CSSProperties}
                  onPointerMove={spotlight}
                >
                  <span className="step-badge">{step}</span>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="landing-section reveal" id="features">
            <div className="section-head">
              <div className="kicker">
                <Layers />
                Contributor tools
              </div>
              <h2>
                From first issue to <em>merged.</em>
              </h2>
            </div>
            <div className="toolset bento">
              {(
                [
                  {
                    page: 'inbox',
                    label: 'Know what needs a reply',
                    copy: 'Separate review requests, failing checks, and conflicts from PRs waiting on a maintainer.',
                    Icon: Inbox,
                    wide: true,
                    preview: (
                      <div className="bento-preview preview-inbox" aria-hidden>
                        <div className="preview-chip amber">
                          <span className="pulse-dot" /> Changes requested · #412
                        </div>
                        <div className="preview-chip red">CI failing · lint</div>
                        <div className="preview-chip green">Approved · ready</div>
                      </div>
                    ),
                  },
                  {
                    page: 'discover',
                    label: 'Find a starting point',
                    copy: 'Filter open issues by language, label, and assignment. Save the ones you want to investigate.',
                    Icon: Compass,
                    wide: false,
                    preview: (
                      <div className="bento-preview preview-tags" aria-hidden>
                        <span>good first issue</span>
                        <span>help wanted</span>
                        <span>TypeScript</span>
                      </div>
                    ),
                  },
                  {
                    page: 'repositories',
                    label: 'Remember the repo rules',
                    copy: 'Keep contribution guidelines, setup notes, and reminders beside each project.',
                    Icon: BookMarked,
                    wide: false,
                    preview: (
                      <div className="bento-preview preview-rules" aria-hidden>
                        <div>
                          <CheckCircle2 /> Run `npm test` before PR
                        </div>
                        <div>
                          <CheckCircle2 /> Sign DCO commit trailer
                        </div>
                      </div>
                    ),
                  },
                  {
                    page: 'goals',
                    label: 'Pick up where you left off',
                    copy: 'Turn the next step into a private task with a due date. Follow up when you’re ready.',
                    Icon: Target,
                    wide: false,
                    preview: (
                      <div className="bento-preview preview-goal" aria-hidden>
                        <div className="goal-bar">
                          <span style={{ width: '72%' }} />
                        </div>
                        <small>3 of 4 milestones complete</small>
                      </div>
                    ),
                  },
                  {
                    page: 'analytics',
                    label: 'See where time goes',
                    copy: 'Compare merge times, open work, and outcomes across your repositories.',
                    Icon: ChartNoAxesCombined,
                    wide: true,
                    preview: (
                      <div className="bento-preview preview-bars" aria-hidden>
                        {[38, 64, 52, 86, 72, 95, 68].map((h, idx) => (
                          <span
                            key={idx}
                            style={{ '--h': `${h}%`, '--i': idx } as React.CSSProperties}
                          />
                        ))}
                      </div>
                    ),
                  },
                  {
                    page: 'programs',
                    label: 'Prepare for GSoC',
                    copy: 'Compare organizations, plan milestones, and keep proposal notes alongside your contributions.',
                    Icon: GraduationCap,
                    wide: false,
                    preview: (
                      <div className="bento-preview preview-gsoc" aria-hidden>
                        <span>Org research</span>
                        <ArrowRight />
                        <span>Proposal</span>
                        <ArrowRight />
                        <span>Merged</span>
                      </div>
                    ),
                  },
                ] as const
              ).map(({ page, label, copy, Icon, wide, preview }, idx) => (
                <a
                  key={page}
                  href={'/demo/' + page}
                  className={`bento-card ${wide ? 'wide' : ''}`}
                  style={{ '--delay': `${idx * 65}ms` } as React.CSSProperties}
                  onPointerMove={spotlight}
                >
                  <div className="bento-top">
                    <span className="bento-icon">
                      <Icon />
                    </span>
                    <ArrowUpRight className="bento-arrow" />
                  </div>
                  <h3>{label}</h3>
                  <p>{copy}</p>
                  {preview}
                </a>
              ))}
            </div>
          </section>
          <section className="landing-section questions reveal" id="faq">
            <div>
              <div className="kicker">
                <CircleHelp />
                FAQ
              </div>
              <h2>
                Before you <br />
                connect.
              </h2>
            </div>
            <div>
              {[
                [
                  'Can I try contriDeck without signing in?',
                  'Yes. Explore the demo with sample data or look up a public GitHub profile. In both modes your preferences stay in this browser.',
                ],
                [
                  'Which repositories can contriDeck see?',
                  'contriDeck tracks public contributions. It imports pull requests and issues you authored, plus open issues assigned to you. Private repositories stay out of the workspace.',
                ],
                [
                  'Can contriDeck change anything on GitHub?',
                  'No. Notes, reminders, and inbox actions stay in contriDeck. You decide when to comment, push a change, or merge on GitHub.',
                ],
                [
                  'How often does my inbox refresh?',
                  'Signed-in workspaces check for updates about every 15 minutes while active. You can also start a sync from the workspace. GitHub rate limits can delay updates.',
                ],
                [
                  'How do I disconnect my account?',
                  'Open Settings to export your data, disconnect GitHub, or delete your workspace. You can also revoke authorization from GitHub settings.',
                ],
              ].map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
          <section className="last-call reveal">
            <div className="kicker">
              <Sparkles />
              Ready when you are
            </div>
            <h2>What needs your attention?</h2>
            <p className="last-call-sub">
              Open your public contribution inbox in seconds — no webhooks or write access required.
            </p>
            <div className="row ctas last-call-ctas">
              <button className="btn primary sheen" onClick={connect} disabled={busy}>
                <Github />
                {user ? 'Open workspace' : 'Connect with GitHub'}
              </button>
              <a href="/demo" className="btn ghost-btn">
                <Play />
                Try live demo
              </a>
            </div>
          </section>
        </main>
      )}
      <footer>
        <Brand />
        <a href="/changelog">Changelog</a>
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
