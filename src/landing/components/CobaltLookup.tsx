import { useState } from 'react'
import { AlertCircle, ArrowRight, ArrowUpRight, Loader2, Search } from 'lucide-react'
import { assess, ago } from '../../engine'
import type { Item } from '../../types'

type PublicResult = {
  user: { login: string; id: number; avatar?: string }
  items: Item[]
  warning?: string
}

export default function CobaltLookup() {
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<PublicResult | null>(null)

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = username.trim()
    if (!/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(clean)) {
      setError('Enter a valid GitHub username (1–39 letters, numbers, or single hyphens).')
      setResult(null)
      return
    }
    setLoading(true)
    setError('')
    try {
      const r = await fetch('/api/public?login=' + encodeURIComponent(clean))
      let data: PublicResult & { error?: string }
      if (r.status === 502 || !r.headers.get('content-type')?.includes('json')) {
        const { syncGithub } = await import('../../../github.mjs')
        data = (await syncGithub({ login: clean })) as unknown as PublicResult
      } else {
        data = await r.json()
        if (!r.ok) throw Error(data.error || `Lookup failed (${r.status}).`)
      }
      setResult(data)
    } catch (err) {
      setResult(null)
      setError((err as Error).message || 'Unable to reach GitHub right now.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mk-cobalt-lookup" id="lookup" aria-labelledby="mk-lookup-title" data-reveal>
      <div className="mk-wrap">
        <div className="mk-lookup-card">
          <div className="mk-lookup-copy">
            <span className="mk-mono mk-cobalt-tag">PUBLIC GITHUB LOOKUP</span>
            <h2 id="mk-lookup-title" className="mk-h2">
              Try your own GitHub profile right now.
            </h2>
            <p>
              Fetches real public authored pull requests, authored issues, and open assigned issues
              directly from GitHub. No sign-in required; anonymous GitHub rate limits apply.
            </p>
          </div>

          <form className="mk-lookup-form" onSubmit={handleLookup} noValidate>
            <label htmlFor="mk-username-input" className="sr-only">
              GitHub username
            </label>
            <div className="mk-lookup-input-wrap">
              <span className="mk-mono">github.com /</span>
              <input
                id="mk-username-input"
                type="text"
                placeholder="SiddheshCodes4554"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  if (error) setError('')
                }}
                aria-invalid={!!error}
                autoComplete="off"
                spellCheck={false}
              />
              <button type="submit" className="mk-btn-ink" disabled={loading}>
                {loading ? <Loader2 className="spin" /> : <Search />}
                {loading ? 'Fetching…' : 'Inspect profile'}
              </button>
            </div>

            <div className="mk-lookup-samples">
              <span className="mk-mono">Try:</span>
              {['SiddheshCodes4554', 'gaearon', 'sindresorhus'].map((u) => (
                <button key={u} type="button" onClick={() => setUsername(u)}>
                  {u}
                </button>
              ))}
            </div>
          </form>

          {error && (
            <div className="mk-lookup-err" role="alert">
              <AlertCircle />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="mk-lookup-live" aria-live="polite">
              <div className="mk-live-head">
                <div className="mk-live-user">
                  {result.user.avatar && (
                    <img
                      src={result.user.avatar}
                      alt={`${result.user.login} avatar`}
                      width="40"
                      height="40"
                    />
                  )}
                  <div>
                    <strong>@{result.user.login}</strong>
                    <span className="mk-mono">{result.items.length} public items loaded</span>
                  </div>
                </div>
                <a
                  href={`/public/${encodeURIComponent(result.user.login)}`}
                  className="mk-btn-cobalt"
                >
                  Open full workspace <ArrowUpRight />
                </a>
              </div>

              {result.warning && <p className="mk-live-warn">{result.warning}</p>}

              {result.items.length === 0 ? (
                <p className="mk-live-empty">
                  No public pull requests or assigned issues returned for @{result.user.login}.
                </p>
              ) : (
                <ul className="mk-live-list">
                  {result.items.slice(0, 4).map((item) => {
                    const st = assess(item)
                    return (
                      <li key={item.id}>
                        <span className="mk-mono">
                          {item.repo} #{item.number}
                        </span>
                        <strong>{item.title}</strong>
                        <span className="mk-mono">
                          {st.reason} · {ago(item.updated)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          <div className="mk-lookup-pathways">
            <a href="/demo/analytics">
              Compare time to merge <ArrowRight />
            </a>
            <a href="/demo/discover">
              Find an unassigned issue <ArrowRight />
            </a>
            <a href="/demo/programs">
              Track a GSoC organization <ArrowRight />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
