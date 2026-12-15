import { useState, useEffect, type CSSProperties, type PointerEvent } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Github,
  Search,
  Menu,
  X,
  Play,
  Compass,
  BookMarked,
  Inbox,
  Target,
  ChartNoAxesCombined,
  GraduationCap,
  Plus,
  CheckCircle2,
  GitPullRequest,
  GitMerge,
  CircleDot,
  CircleX,
  TriangleAlert,
  MessageSquareText,
  Command,
  ShieldCheck,
  Clock,
  Pin,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react'
import { Brand, Modal } from './ui'
import { seed } from './demo'
import { assess, ago, active } from './engine'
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

const lenses = [
  {
    id: 'contributor',
    label: 'Open-Source Contributor',
    badge: 'Track PRs across 10+ repos',
    headline: 'Stop losing track of pull requests.',
    sub: 'One calm desk for every public PR, failing CI check, and maintainer review—without touching GitHub’s noisy notification feed.',
    metric: '3× faster review turnaround',
  },
  {
    id: 'gsoc',
    label: 'GSoC Applicant',
    badge: 'Organize orgs & proposals',
    headline: 'Turn scattered PRs into a GSoC plan.',
    sub: 'Compare target organizations, track your merged patches, keep private proposal drafts, and hit every milestone on time.',
    metric: '100% private prep notes',
  },
  {
    id: 'explorer',
    label: 'First-Time Explorer',
    badge: 'Zero sign-in required',
    headline: 'Find issues you can actually land.',
    sub: 'Filter open issues by language and assignment, save repository setup rules, and preview any public GitHub profile instantly.',
    metric: 'Instant @username lookup',
  },
] as const

const sampleItems = seed()
const workbenchRows = sampleItems.slice(0, 6)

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
  const [modal, set] = useState(
    location.search.includes('error=') ? 'error' : location.search.includes('pair=1') ? 'setup' : '',
  )
  const [menu, toggle] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [progress, setProgress] = useState(0)

  // Interactive landing states
  const [lensIdx, setLensIdx] = useState(0)
  const [heroUsername, setHeroUsername] = useState('')
  const [pinnedIds, setPinnedIds] = useState<string[]>([])
  const [wbFilter, setWbFilter] = useState<'all' | 'action' | 'waiting' | 'merged'>('all')
  const [wbSelectedId, setWbSelectedId] = useState(workbenchRows[0]?.id ?? '')
  const [scratchNotes, setScratchNotes] = useState<Record<string, string>>({})
  const [compareMode, setCompareMode] = useState<'after' | 'before'>('after')
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    dco: true,
    tests: true,
    lint: false,
  })
  const [gsocStep, setGsocStep] = useState(1)

  const route = location.pathname.slice(1)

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
      setScrolled(y > 20)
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
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' },
    )
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [route])

  const connect = () =>
    user
      ? location.assign('/app')
      : desktop && code
        ? void pair()
        : configured
          ? location.assign('/auth/github')
          : set('setup')

  const spotlight = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--cx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--cy', `${e.clientY - r.top}px`)
  }

  const togglePin = (id: string) =>
    setPinnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const activeLens = lenses[lensIdx]

  const filteredWorkbench = workbenchRows.filter((item) => {
    if (wbFilter === 'all') return true
    const { owner } = assess(item)
    if (wbFilter === 'merged') return item.state === 'MERGED'
    if (wbFilter === 'action') return active(item) && owner === 'you'
    return active(item) && owner !== 'you'
  })

  const selectedWb =
    filteredWorkbench.find((i) => i.id === wbSelectedId) || filteredWorkbench[0] || workbenchRows[0]
  const selectedStatus = assess(selectedWb)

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
      <div className="scroll-rail" aria-hidden style={{ transform: `scaleX(${progress})` }} />

      <header className={`swiss-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="swiss-nav-inner">
          <Brand />
          <nav
            id="landing-links"
            aria-label="Main"
            className={menu ? 'show' : ''}
            onClick={() => toggle(false)}
          >
            <a href="/#triage">Live Triage</a>
            <a href="/#compare">Signal vs Noise</a>
            <a href="/#features">Capabilities</a>
            <a href="/#faq">FAQ</a>
            <a href="https://github.com/SiddheshCodes4554/ContriDeck" target="_blank" rel="noopener noreferrer">
              GitHub <ArrowUpRight />
            </a>
          </nav>
          <div className="nav-right">
            <button
              type="button"
              className="lookup-pill"
              onClick={() => set('lookup')}
              title="Look up public profile (Ctrl+K)"
            >
              <Search />
              <span>Lookup</span>
              <kbd>
                <Command />K
              </kbd>
            </button>
            <button className="btn ink-btn" onClick={connect} disabled={busy}>
              {user ? 'Open Workspace' : 'Connect GitHub'} <ArrowUpRight />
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
        <article className="legal-doc">
          <h1>{route[0].toUpperCase() + route.slice(1)}</h1>
          {info[route].map(([a, b]) => (
            <section key={a}>
              <h2>{a}</h2>
              <p>{b}</p>
            </section>
          ))}
          <a className="btn ink-btn" href="/demo">
            Explore demo <ArrowRight />
          </a>
        </article>
      ) : (
        <main>
          {/* HERO: Editorial Swiss Grid + Interactive Live Triage Deck */}
          <section className="swiss-hero" aria-labelledby="hero-title">
            <div className="hero-grid-bg" aria-hidden />
            <div className="hero-container">
              <div className="hero-left">
                <div className="lens-switcher" role="tablist" aria-label="Choose your workflow">
                  {lenses.map((l, idx) => (
                    <button
                      key={l.id}
                      role="tab"
                      aria-selected={lensIdx === idx}
                      className={`lens-tab ${lensIdx === idx ? 'active' : ''}`}
                      onClick={() => setLensIdx(idx)}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>

                <div className="hero-eyebrow">
                  <span className="live-dot" aria-hidden />
                  <span>{activeLens.badge}</span>
                </div>

                <h1 id="hero-title" key={activeLens.id} className="kinetic-title">
                  {activeLens.headline}
                </h1>

                <p className="hero-sub">{activeLens.sub}</p>

                <div className="hero-actions">
                  <button className="btn cobalt-btn" onClick={connect} disabled={busy}>
                    <Github />
                    {user ? 'Open Workspace' : busy ? 'Connecting…' : 'Connect with GitHub'}
                  </button>
                  <a href="/demo" className="btn paper-btn">
                    <Play />
                    Launch Live Demo
                  </a>
                </div>

                <form
                  className="hero-quick-lookup"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (heroUsername.trim()) location.assign('/public/' + heroUsername.trim())
                  }}
                >
                  <span className="prefix">github.com/</span>
                  <input
                    aria-label="Preview any public GitHub username"
                    placeholder="torvalds, gaearon, or your username…"
                    pattern="[a-zA-Z0-9\-]{1,39}"
                    value={heroUsername}
                    onChange={(e) => setHeroUsername(e.target.value)}
                  />
                  <button type="submit" disabled={!heroUsername.trim()}>
                    Inspect <ArrowRight />
                  </button>
                </form>

                <div className="hero-footnote">
                  <span>
                    <ShieldCheck /> Read-only public scopes
                  </span>
                  <span>
                    <Clock /> 15-min background sync
                  </span>
                  <span className="highlight-stat">{activeLens.metric}</span>
                </div>
              </div>

              {/* Interactive Tactile Card Stack */}
              <div className="hero-right">
                <div className="deck-frame" onPointerMove={spotlight}>
                  <div className="deck-header">
                    <span className="deck-title">
                      <Inbox /> Action Queue · Sample
                    </span>
                    <span className="deck-hint">Click a card to pin</span>
                  </div>
                  <div className="deck-cards">
                    {workbenchRows.slice(0, 4).map((item, idx) => {
                      const st = assess(item)
                      const isPinned = pinnedIds.includes(item.id)
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`deck-card ${isPinned ? 'pinned' : ''}`}
                          style={{ '--i': idx } as CSSProperties}
                          onClick={() => togglePin(item.id)}
                        >
                          <div className="deck-card-top">
                            <span className="repo-pill">{item.repo}</span>
                            <span
                              className={`state-tag ${
                                item.state === 'MERGED'
                                  ? 'merged'
                                  : item.ci === 'FAILING'
                                    ? 'fail'
                                    : st.owner === 'you'
                                      ? 'warn'
                                      : 'ok'
                              }`}
                            >
                              {item.state === 'MERGED'
                                ? 'Merged'
                                : st.reason === 'No confirmed action'
                                  ? 'Waiting'
                                  : st.reason}
                            </span>
                          </div>
                          <strong>{item.title}</strong>
                          <div className="deck-card-foot">
                            <span>
                              #{item.number} · updated {ago(item.updated)}
                            </span>
                            <span className={`pin-badge ${isPinned ? 'on' : ''}`}>
                              <Pin /> {isPinned ? 'Pinned' : 'Pin'}
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* CONTRAST DARK WORKBENCH: Interactive Evidence Inspector */}
          <section className="workbench-band reveal" id="triage" aria-label="Interactive triage workbench">
            <div className="band-inner">
              <div className="band-head">
                <div>
                  <div className="mono-kicker">01 / LIVE EVIDENCE WORKBENCH</div>
                  <h2>Click any item. See why it’s waiting.</h2>
                </div>
                <div className="wb-filters" role="group" aria-label="Filter sample items">
                  {(
                    [
                      ['all', 'All'],
                      ['action', 'Needs Action'],
                      ['waiting', 'Waiting'],
                      ['merged', 'Merged'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      className={wbFilter === key ? 'active' : ''}
                      onClick={() => {
                        setWbFilter(key)
                        const first = workbenchRows.find((item) => {
                          if (key === 'all') return true
                          const { owner } = assess(item)
                          if (key === 'merged') return item.state === 'MERGED'
                          if (key === 'action') return active(item) && owner === 'you'
                          return active(item) && owner !== 'you'
                        })
                        if (first) setWbSelectedId(first.id)
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="wb-shell">
                <div className="wb-list">
                  {filteredWorkbench.map((item) => {
                    const st = assess(item)
                    const selected = item.id === selectedWb.id
                    return (
                      <button
                        key={item.id}
                        className={`wb-row ${selected ? 'selected' : ''}`}
                        onClick={() => setWbSelectedId(item.id)}
                      >
                        <span className="wb-icon">
                          {item.state === 'MERGED' ? (
                            <GitMerge className="c-purple" />
                          ) : item.ci === 'FAILING' ? (
                            <CircleX className="c-red" />
                          ) : item.review === 'CHANGES_REQUESTED' ? (
                            <MessageSquareText className="c-amber" />
                          ) : item.merge === 'CONFLICTING' ? (
                            <TriangleAlert className="c-amber" />
                          ) : item.type === 'issue' ? (
                            <CircleDot className="c-green" />
                          ) : (
                            <GitPullRequest className="c-blue" />
                          )}
                        </span>
                        <div className="wb-row-main">
                          <strong>{item.title}</strong>
                          <small>
                            {item.repo} #{item.number} · {st.reason === 'No confirmed action' ? 'Waiting on maintainer' : st.reason}
                          </small>
                        </div>
                        <span className="wb-age">{ago(item.updated)}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="wb-inspector">
                  <div className="wb-insp-head">
                    <span className="mono-badge">
                      {selectedWb.repo} #{selectedWb.number}
                    </span>
                    <a href={'/demo/overview?item=' + selectedWb.id} className="wb-open-link">
                      Open in Demo <ArrowUpRight />
                    </a>
                  </div>
                  <h3>{selectedWb.title}</h3>
                  <div className="wb-evidence-grid">
                    <div>
                      <span>CI Status</span>
                      <strong>{selectedWb.ci || 'PASSING'}</strong>
                    </div>
                    <div>
                      <span>Review</span>
                      <strong>{selectedWb.review || 'PENDING'}</strong>
                    </div>
                    <div>
                      <span>Mergeable</span>
                      <strong>{selectedWb.merge || 'CLEAN'}</strong>
                    </div>
                    <div>
                      <span>Verdict</span>
                      <strong>{selectedStatus.owner === 'you' ? 'Your turn' : 'No action needed'}</strong>
                    </div>
                  </div>
                  <p className="wb-event-snippet">
                    {selectedWb.events?.[0]?.text ||
                      'Snapshot synced cleanly. Add a private reminder or inspect full diff in the demo.'}
                  </p>
                  <div className="wb-note-box">
                    <label htmlFor="wb-note">Try private contributor note (local only)</label>
                    <textarea
                      id="wb-note"
                      rows={2}
                      placeholder="e.g., Rebase onto main after #470 lands, rerun vitest…"
                      value={scratchNotes[selectedWb.id] || ''}
                      onChange={(e) =>
                        setScratchNotes((prev) => ({ ...prev, [selectedWb.id]: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SIGNAL VS NOISE: Interactive Before / After Morph */}
          <section className="compare-section reveal" id="compare">
            <div className="compare-head">
              <div>
                <div className="mono-kicker">02 / SIGNAL OVER NOISE</div>
                <h2>Why not just use GitHub notifications?</h2>
              </div>
              <div className="compare-toggle" role="group" aria-label="Comparison view">
                <button
                  className={compareMode === 'before' ? 'active' : ''}
                  onClick={() => setCompareMode('before')}
                >
                  Standard Feed
                </button>
                <button
                  className={compareMode === 'after' ? 'active' : ''}
                  onClick={() => setCompareMode('after')}
                >
                  contriDeck Inbox
                </button>
              </div>
            </div>

            <div className={`compare-stage ${compareMode}`}>
              {compareMode === 'before' ? (
                <div className="compare-list noisy" key="before">
                  {[
                    ['dependabot[bot]', 'Bump vite from 6.4.5 to 6.4.6 across 4 forks', 'Unread · 14m'],
                    ['github-actions[bot]', 'Workflow run cancelled on refs/pull/112/merge', 'Unread · 1h'],
                    ['stale[bot]', 'This issue has been automatically marked as stale', 'Unread · 3h'],
                    ['maintainer-x', 'Commented on #412: "Looks good, just one nit..." (buried)', 'Read · 2d'],
                  ].map(([who, msg, time]) => (
                    <div key={msg} className="compare-row">
                      <span className="noise-dot" />
                      <div>
                        <strong>{who}</strong>
                        <p>{msg}</p>
                      </div>
                      <small>{time}</small>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="compare-list calm" key="after">
                  {[
                    ['Action Required', 'PR #412 · Address maintainer nit on OAuth state', 'Review requested', 'amber'],
                    ['CI Failing', 'PR #479 · Fix Windows path normalization in tests', 'Lint failed', 'red'],
                    ['Ready to Merge', 'PR #465 · Add SQLite WAL cleanup on exit', 'All checks green', 'green'],
                    ['Waiting', 'PR #481 · Docs: update Vercel environment guide', 'Awaiting review', 'blue'],
                  ].map(([tag, title, status, tone]) => (
                    <div key={title} className="compare-row">
                      <span className={`signal-pill ${tone}`}>{tag}</span>
                      <div>
                        <strong>{title}</strong>
                      </div>
                      <small className="signal-status">{status}</small>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* INTERACTIVE BENTO CAPABILITIES */}
          <section className="capabilities-section reveal" id="features">
            <div className="cap-head">
              <div className="mono-kicker">03 / BUILT FOR CONTRIBUTORS</div>
              <h2>Everything between your first fork and your fiftieth merge.</h2>
            </div>

            <div className="swiss-bento">
              <a href="/demo/inbox" className="s-card span-2" onPointerMove={spotlight}>
                <div className="s-card-top">
                  <span className="s-icon">
                    <Inbox />
                  </span>
                  <ArrowUpRight className="s-arrow" />
                </div>
                <h3>Evidence-first Action Inbox</h3>
                <p>
                  Automatically separates PRs that need your reply, failing CI, or rebase from work waiting on a
                  maintainer.
                </p>
                <div className="s-widget chips">
                  <span className="w-chip amber">Changes requested</span>
                  <span className="w-chip red">CI failing</span>
                  <span className="w-chip green">Approved</span>
                  <span className="w-chip">Snoozed until tomorrow</span>
                </div>
              </a>

              <a href="/demo/discover" className="s-card" onPointerMove={spotlight}>
                <div className="s-card-top">
                  <span className="s-icon">
                    <Compass />
                  </span>
                  <ArrowUpRight className="s-arrow" />
                </div>
                <h3>Issue Discovery</h3>
                <p>Filter open issues by language, label, and assignment. Bookmark targets before you fork.</p>
                <div className="s-widget tags">
                  <span>good first issue</span>
                  <span>help wanted</span>
                  <span>TypeScript</span>
                </div>
              </a>

              <div
                className="s-card interactive-card"
                onPointerMove={spotlight}
                role="region"
                aria-label="Repository rules preview"
              >
                <div className="s-card-top">
                  <span className="s-icon">
                    <BookMarked />
                  </span>
                  <a href="/demo/repositories" className="s-inline-link">
                    Demo <ArrowUpRight />
                  </a>
                </div>
                <h3>Repository Playbooks</h3>
                <p>Keep per-repo setup commands, DCO rules, and test checklists right beside your PRs.</p>
                <div className="s-widget checklist">
                  {(
                    [
                      ['dco', 'Sign-off DCO commit (-s)'],
                      ['tests', 'Run npm test locally'],
                      ['lint', 'Check strict TypeScript'],
                    ] as const
                  ).map(([k, text]) => (
                    <button
                      key={k}
                      type="button"
                      className={checklist[k] ? 'checked' : ''}
                      onClick={() => setChecklist((p) => ({ ...p, [k]: !p[k] }))}
                    >
                      <CheckCircle2 />
                      <span>{text}</span>
                    </button>
                  ))}
                </div>
              </div>

              <a href="/demo/analytics" className="s-card" onPointerMove={spotlight}>
                <div className="s-card-top">
                  <span className="s-icon">
                    <ChartNoAxesCombined />
                  </span>
                  <ArrowUpRight className="s-arrow" />
                </div>
                <h3>Merge Velocity Analytics</h3>
                <p>Compare merge times, open work, and cohort outcomes across every repository you contribute to.</p>
                <div className="s-widget bars" aria-hidden>
                  {[42, 68, 54, 88, 76, 96].map((h, i) => (
                    <span key={i} style={{ '--h': `${h}%`, '--i': i } as CSSProperties} />
                  ))}
                </div>
              </a>

              <div
                className="s-card interactive-card"
                onPointerMove={spotlight}
                role="region"
                aria-label="GSoC milestone preview"
              >
                <div className="s-card-top">
                  <span className="s-icon">
                    <GraduationCap />
                  </span>
                  <a href="/demo/programs" className="s-inline-link">
                    Demo <ArrowUpRight />
                  </a>
                </div>
                <h3>GSoC & Program Planner</h3>
                <p>Compare organizations, log milestones, and keep proposal notes private alongside your PRs.</p>
                <div className="s-widget stepper">
                  {['Shortlist', 'First PRs', 'Proposal', 'Merged'].map((step, i) => (
                    <button
                      key={step}
                      type="button"
                      className={i <= gsocStep ? 'done' : ''}
                      onClick={() => setGsocStep(i)}
                    >
                      {step}
                    </button>
                  ))}
                </div>
              </div>

              <a href="/demo/goals" className="s-card span-3 compact-band" onPointerMove={spotlight}>
                <div className="compact-left">
                  <span className="s-icon">
                    <Target />
                  </span>
                  <div>
                    <h3>Private Goals & Reminders</h3>
                    <p>
                      Turn any PR follow-up into a personal task with a due date. Everything stays private in your
                      workspace.
                    </p>
                  </div>
                </div>
                <span className="compact-cta">
                  Explore Goals in Demo <ArrowRight />
                </span>
              </a>
            </div>
          </section>

          {/* FAQ */}
          <section className="swiss-faq reveal" id="faq">
            <div className="faq-left">
              <div className="mono-kicker">04 / QUESTIONS</div>
              <h2>Before you connect.</h2>
              <p>
                Transparent defaults, public-only GitHub scopes, and zero write permissions.
              </p>
            </div>
            <div className="faq-list">
              {[
                [
                  'Can I try contriDeck without signing in?',
                  'Yes. Explore the demo with sample data or look up any public GitHub profile. In both modes your preferences stay in this browser.',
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
                  'Signed-in workspaces check for updates about every 15 minutes while active. You can also trigger a manual sync from the workspace.',
                ],
                [
                  'How do I disconnect my account?',
                  'Open Settings to export your data, disconnect GitHub, or delete your workspace. You can also revoke authorization from GitHub settings.',
                ],
              ].map(([q, a]) => (
                <details key={q}>
                  <summary>
                    <span>{q}</span>
                    <Plus />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* CLOSING CTA */}
          <section className="closing-band reveal">
            <div className="closing-inner">
              <div className="mono-kicker">
                <Sparkles /> READY IN SECONDS
              </div>
              <h2>Bring calm to your open-source workflow.</h2>
              <div className="closing-actions">
                <button className="btn cobalt-btn" onClick={connect} disabled={busy}>
                  <Github />
                  {user ? 'Open Workspace' : 'Connect with GitHub'}
                </button>
                <a href="/demo" className="btn dark-outline-btn">
                  <SlidersHorizontal />
                  Explore Live Demo
                </a>
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="swiss-footer">
        <div className="swiss-footer-inner">
          <Brand />
          <div className="footer-links">
            <a href="/changelog">Changelog</a>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="/help">Help</a>
          </div>
        </div>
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
