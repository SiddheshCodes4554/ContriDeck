import { useState } from 'react'
import { ArrowRight } from 'lucide-react'

export default function LookupFrame() {
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = username.trim()
    if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(clean)) {
      setError('Enter a valid GitHub username (1–39 letters, numbers, or single hyphens).')
      return
    }
    setError('')
    location.assign('/public/' + encodeURIComponent(clean))
  }

  return (
    <section className="ed-lookup" id="lookup" aria-labelledby="ed-lookup-title">
      <div className="ed-wrap">
        <div className="ed-lookup-grid">
          <div>
            <span className="ed-mono ed-kicker">PUBLIC GITHUB LOOKUP</span>
            <h2 id="ed-lookup-title" className="ed-h2">
              Try your own profile.
            </h2>
            <p className="ed-sub">
              Public lookup reads your public authored pull requests, authored issues, and open
              assigned issues directly from GitHub without signing in. Anonymous GitHub rate limits
              apply, and any local notes stay in this browser.
            </p>
          </div>

          <form className="ed-lookup-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="ed-username-input" className="ed-mono">
              GITHUB USERNAME
            </label>
            <div className="ed-lookup-row">
              <span className="ed-mono ed-lookup-prefix">github.com/</span>
              <input
                id="ed-username-input"
                type="text"
                name="login"
                placeholder="SiddheshCodes4554"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  if (error) setError('')
                }}
                aria-invalid={!!error}
                aria-describedby={error ? 'ed-lookup-err' : undefined}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className="ed-btn-primary">
                Look up <ArrowRight />
              </button>
            </div>
            {error && (
              <p id="ed-lookup-err" className="ed-lookup-error" role="alert">
                {error}
              </p>
            )}
          </form>
        </div>

        <div className="ed-pathways" aria-label="Explore the demo workspace">
          <a href="/demo/analytics" className="ed-pathway">
            <span className="ed-mono">ANALYTICS</span>
            <strong>Compare time to merge</strong>
            <p>See merge rates and median turnaround across your repositories.</p>
            <span className="ed-pathway-go">
              Open Analytics <ArrowRight />
            </span>
          </a>
          <a href="/demo/discover" className="ed-pathway">
            <span className="ed-mono">DISCOVER</span>
            <strong>Find an unassigned issue</strong>
            <p>Search open issues by language, label, and assignment status.</p>
            <span className="ed-pathway-go">
              Open Discover <ArrowRight />
            </span>
          </a>
          <a href="/demo/programs" className="ed-pathway">
            <span className="ed-mono">PROGRAMS</span>
            <strong>Track a GSoC organization</strong>
            <p>Keep target organizations, milestones, and proposal notes private.</p>
            <span className="ed-pathway-go">
              Open Programs <ArrowRight />
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}
