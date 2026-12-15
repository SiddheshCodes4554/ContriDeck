import { ArrowRight, Github, Search } from 'lucide-react'

export default function Hero({
  user,
  busy,
  onConnect,
  onOpenLookup,
}: {
  user?: string
  busy: boolean
  onConnect: () => void
  onOpenLookup: () => void
}) {
  return (
    <section className="cd-hero" aria-labelledby="cd-hero-title">
      <div className="cd-hero-inner">
        <div className="cd-hero-meta-row">
          <span className="cd-mono-tag">CONTRIBUTION WORKSPACE · PUBLIC GITHUB</span>
          <span className="cd-mono-tag muted">NO AI · NO EMAIL SPAM · READ-ONLY SCOPES</span>
        </div>

        <div className="cd-hero-grid">
          <div className="cd-hero-headline-col">
            <h1 id="cd-hero-title" className="cd-display-h1">
              <span className="line-mask">
                <span>You opened</span>
              </span>
              <span className="line-mask">
                <span>the PR.</span>
              </span>
              <span className="line-mask accent-line">
                <span>Then what?</span>
              </span>
            </h1>
          </div>

          <div className="cd-hero-lead-col">
            <p className="cd-hero-lead">
              Track pull requests, review requests, failing checks, merge conflicts and assigned issues
              across the GitHub repositories you contribute to. See what changed and decide what to work
              on next.
            </p>

            <div className="cd-hero-actions">
              <button
                type="button"
                className="cd-btn-primary hero-primary"
                onClick={onConnect}
                disabled={busy}
              >
                <Github />
                {user ? 'Open workspace' : busy ? 'Connecting…' : 'Connect GitHub'}
              </button>
              <a href="/demo" className="cd-btn-secondary">
                Try the workspace <ArrowRight />
              </a>
            </div>

            <div className="cd-hero-tertiary">
              <button type="button" className="cd-text-action" onClick={onOpenLookup}>
                <Search />
                Explore a public profile
                <ArrowRight />
              </button>
              <span className="cd-hero-note">
                Sample data below is illustrative; connect or look up any username for live GitHub state.
              </span>
            </div>
          </div>
        </div>

        <div className="cd-hero-repo-strip" aria-label="Sample tracked repositories">
          {[
            ['vercel/next.js', '#4821', 'Changes requested'],
            ['facebook/react', '#2910', 'CI check failed'],
            ['python/cpython', '#1142', 'Merge conflict'],
            ['zulip/zulip', '#3011', 'Maintainer replied'],
            ['vitejs/vite', '#1884', 'Issue assigned'],
            ['nodejs/node', '#5520', 'Merged'],
          ].map(([repo, num, state]) => (
            <a key={repo} href="#router" className="cd-repo-chip">
              <span className="repo">{repo}</span>
              <span className="num">{num}</span>
              <span className="st">{state}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
