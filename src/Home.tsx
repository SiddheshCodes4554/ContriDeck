import { useEffect, useState } from 'react'
import { ArrowRight, Github } from 'lucide-react'
import { Modal } from './ui'
import Navigation from './landing/components/Navigation'
import Hero from './landing/components/Hero'
import ContributionRouter from './landing/components/ContributionRouter'
import ActionInboxExperience from './landing/components/ActionInboxExperience'
import PullRequestLifecycle from './landing/components/PullRequestLifecycle'
import ProfileExplorer from './landing/components/ProfileExplorer'
import AnalyticsExperience from './landing/components/AnalyticsExperience'
import IssueExplorer from './landing/components/IssueExplorer'
import ProgramPreparation from './landing/components/ProgramPreparation'
import PermissionsExplorer from './landing/components/PermissionsExplorer'
import ClosingScene from './landing/components/ClosingScene'
import Footer from './landing/components/Footer'
import { useRevealObserver } from './landing/motion/useMotion'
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
  const [modal, set] = useState(
    location.search.includes('error=') ? 'error' : location.search.includes('pair=1') ? 'setup' : '',
  )
  const route = location.pathname.slice(1)

  useRevealObserver(route)

  useEffect(() => {
    const hash = location.hash.slice(1)
    if (hash) document.getElementById(hash)?.scrollIntoView({ behavior: 'instant' })
  }, [])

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
        <input
          id="login"
          required
          name="login"
          pattern="[a-zA-Z0-9\-]{1,39}"
          placeholder="GitHub username"
        />
        <button className="btn primary">
          Import <ArrowRight />
        </button>
      </div>
      <small>Read-only preview. Personal preferences stay in this browser.</small>
    </form>
  )

  return (
    <div className="home">
      <Navigation user={user} busy={busy} onConnect={connect} />

      {Object.hasOwn(info, route) ? (
        <main id="main-content">
          <article className="cd-legal">
            <h1>{route[0].toUpperCase() + route.slice(1)}</h1>
            {info[route].map(([a, b]) => (
              <section key={a}>
                <h2>{a}</h2>
                <p>{b}</p>
              </section>
            ))}
            <a className="cd-btn-primary" href="/demo">
              Explore demo <ArrowRight />
            </a>
          </article>
        </main>
      ) : (
        <main id="main-content">
          <Hero
            user={user}
            busy={busy}
            onConnect={connect}
            onOpenLookup={() => {
              document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth' })
              setTimeout(() => document.getElementById('public-explorer-input')?.focus(), 350)
            }}
          />
          <ContributionRouter />
          <ActionInboxExperience />
          <PullRequestLifecycle />
          <ProfileExplorer />
          <AnalyticsExperience />
          <IssueExplorer />
          <ProgramPreparation />
          <PermissionsExplorer />
          <ClosingScene user={user} busy={busy} onConnect={connect} />
        </main>
      )}

      <Footer />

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
                Use the GitHub CLI account on this PC to sync public contributions. Enter the one-time
                pairing code from the contriDeck terminal.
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
