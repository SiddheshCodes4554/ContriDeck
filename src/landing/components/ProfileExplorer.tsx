import { useState } from 'react'
import { ArrowRight, ArrowUpRight, AlertCircle, Loader2, Search } from 'lucide-react'
import type { Item } from '../../types'
import { assess, ago } from '../../engine'

type PublicResult = {
  user: { login: string; id: number; avatar?: string }
  items: Item[]
  warning?: string
}

export default function ProfileExplorer() {
  const [loginInput, setLoginInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<PublicResult | null>(null)

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = loginInput.trim()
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

  const items = result?.items ?? []
  const openPrs = items.filter((i) => i.type === 'pr' && (i.state === 'OPEN' || i.state === 'DRAFT'))
  const mergedPrs = items.filter((i) => i.type === 'pr' && i.state === 'MERGED')
  const openIssues = items.filter((i) => i.type === 'issue' && i.state === 'OPEN')
  const repos = Array.from(new Set(items.map((i) => i.repo)))

  return (
    <section className="cd-chapter-band dark-band" id="explore" aria-labelledby="explore-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-chapter-head">
          <span className="cd-chapter-label">CHAPTER 04 · PUBLIC GITHUB LOOKUP</span>
          <h2 id="explore-title" className="cd-section-h2">
            Explore your own public GitHub activity.
          </h2>
          <p className="cd-section-sub">
            Enter any public GitHub username to fetch real open pull requests, merged work, and
            assigned issues via contriDeck’s public lookup API. No sign-in required; anonymous GitHub
            rate limits apply.
          </p>
        </div>

        <form className="cd-lookup-bar" onSubmit={handleLookup} noValidate>
          <label htmlFor="public-explorer-input" className="cd-mono">
            github.com /
          </label>
          <input
            id="public-explorer-input"
            type="text"
            placeholder="SiddheshCodes4554"
            value={loginInput}
            onChange={(e) => setLoginInput(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className="cd-btn-primary" disabled={loading}>
            {loading ? <Loader2 className="spin" /> : <Search />}
            {loading ? 'Fetching…' : 'Inspect profile'}
          </button>
        </form>

        {error && (
          <div className="cd-lookup-error" role="alert">
            <AlertCircle />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="cd-lookup-result" aria-live="polite">
            <div className="lr-head">
              <div className="lr-user">
                {result.user.avatar && (
                  <img
                    src={result.user.avatar}
                    alt={`${result.user.login} avatar`}
                    width="44"
                    height="44"
                  />
                )}
                <div>
                  <h3>@{result.user.login}</h3>
                  <span className="cd-mono">
                    {repos.length} public {repos.length === 1 ? 'repository' : 'repositories'} in snapshot
                  </span>
                </div>
              </div>
              <a href={'/public/' + encodeURIComponent(result.user.login)} className="cd-btn-primary">
                Open full public workspace <ArrowUpRight />
              </a>
            </div>

            {result.warning && <p className="lr-warning">{result.warning}</p>}

            <div className="lr-metrics">
              <div>
                <span>Open PRs</span>
                <strong>{openPrs.length}</strong>
              </div>
              <div>
                <span>Merged PRs</span>
                <strong>{mergedPrs.length}</strong>
              </div>
              <div>
                <span>Open issues</span>
                <strong>{openIssues.length}</strong>
              </div>
              <div>
                <span>Repositories</span>
                <strong>{repos.length}</strong>
              </div>
            </div>

            {items.length === 0 ? (
              <p className="lr-empty">
                No public pull requests or assigned issues were returned for @{result.user.login}.
              </p>
            ) : (
              <div className="lr-recent">
                <span className="cd-mono">RECENT PUBLIC CONTRIBUTIONS</span>
                <ul>
                  {items.slice(0, 5).map((item) => {
                    const st = assess(item)
                    return (
                      <li key={item.id}>
                        <span className="cd-mono">{item.repo} #{item.number}</span>
                        <strong>{item.title}</strong>
                        <span className="cd-mono">{st.reason} · {ago(item.updated)}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {!result && !error && (
          <div className="cd-lookup-hints">
            <span className="cd-mono">TRY A PUBLIC PROFILE:</span>
            {['SiddheshCodes4554', 'gaearon', 'sindresorhus'].map((name) => (
              <button
                key={name}
                type="button"
                className="cd-hint-chip"
                onClick={() => setLoginInput(name)}
              >
                {name} <ArrowRight />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
