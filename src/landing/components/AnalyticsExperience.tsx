import { useMemo, useState } from 'react'
import { days, outcomes } from '../../engine'
import { analyticsSampleHistory } from '../data/demonstrationData'

export default function AnalyticsExperience() {
  const [rangeDays, setRangeDays] = useState<number>(90)
  const [repo, setRepo] = useState<string>('all')

  const repos = useMemo(
    () => Array.from(new Set(analyticsSampleHistory.map((i) => i.repo))),
    [],
  )

  const filtered = useMemo(() => {
    const cutoff = Date.now() - rangeDays * days
    return analyticsSampleHistory.filter((i) => {
      if (repo !== 'all' && i.repo !== repo) return false
      return Date.parse(i.created) >= cutoff
    })
  }, [rangeDays, repo])

  const stats = useMemo(() => outcomes(filtered), [filtered])
  const openCount = filtered.filter((i) => i.state === 'OPEN' && i.type === 'pr').length

  const repoDistribution = useMemo(() => {
    const map = new Map<string, { merged: number; open: number; closed: number }>()
    for (const item of filtered) {
      if (item.type !== 'pr') continue
      const cur = map.get(item.repo) ?? { merged: 0, open: 0, closed: 0 }
      if (item.state === 'MERGED') cur.merged++
      else if (item.state === 'CLOSED') cur.closed++
      else cur.open++
      map.set(item.repo, cur)
    }
    return Array.from(map.entries()).map(([name, counts]) => ({
      name,
      ...counts,
      total: counts.merged + counts.open + counts.closed,
    }))
  }, [filtered])

  const maxTotal = Math.max(1, ...repoDistribution.map((r) => r.total))

  return (
    <section className="cd-chapter-band" id="analytics" aria-labelledby="analytics-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-analytics-head">
          <div>
            <span className="cd-chapter-label">CHAPTER 05 · CONTRIBUTION ANALYTICS · SAMPLE COHORT</span>
            <h2 id="analytics-title" className="cd-section-h2">
              Find out where your contributions go.
            </h2>
            <p className="cd-section-sub">
              See which projects you return to, how long pull requests take to merge, and where work
              tends to stall. Calculated directly with contriDeck’s outcome engine.
            </p>
          </div>

          <div className="an-controls">
            <div className="an-seg" role="group" aria-label="Time range">
              {[
                [14, '14d'],
                [30, '30d'],
                [90, '90d'],
              ].map(([d, label]) => (
                <button
                  key={d}
                  type="button"
                  className={rangeDays === d ? 'active' : ''}
                  onClick={() => setRangeDays(Number(d))}
                >
                  {label}
                </button>
              ))}
            </div>
            <select
              aria-label="Filter analytics by repository"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
            >
              <option value="all">All repositories</option>
              {repos.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="an-grid">
          <div className="an-metrics">
            <div className="an-stat">
              <span className="cd-mono">MERGE RATE (TERMINAL PRS)</span>
              <strong>{stats.rate !== null ? `${stats.rate}%` : '—'}</strong>
              <small>
                {stats.merged} merged of {stats.terminal} closed/merged
              </small>
            </div>
            <div className="an-stat">
              <span className="cd-mono">MEDIAN TIME TO MERGE</span>
              <strong>{stats.median !== null ? `${stats.median.toFixed(1)}d` : '—'}</strong>
              <small>Across {stats.n} merged sample PRs</small>
            </div>
            <div className="an-stat">
              <span className="cd-mono">CURRENTLY OPEN</span>
              <strong>{openCount}</strong>
              <small>Active PRs in selected window</small>
            </div>
          </div>

          <div className="an-chart-card" role="region" aria-label="Repository outcome distribution">
            <div className="an-chart-head">
              <span className="cd-mono">OUTCOMES BY REPOSITORY</span>
              <div className="an-legend">
                <span>
                  <i className="dot merged" /> Merged
                </span>
                <span>
                  <i className="dot open" /> Open
                </span>
                <span>
                  <i className="dot closed" /> Closed
                </span>
              </div>
            </div>

            <div className="an-bars">
              {repoDistribution.map((r) => (
                <div key={r.name} className="an-bar-row">
                  <span className="cd-mono an-repo-name">{r.name}</span>
                  <div className="an-bar-track" aria-label={`${r.name}: ${r.merged} merged, ${r.open} open, ${r.closed} closed`}>
                    <div
                      className="an-bar-seg merged"
                      style={{ width: `${(r.merged / maxTotal) * 100}%` }}
                    />
                    <div
                      className="an-bar-seg open"
                      style={{ width: `${(r.open / maxTotal) * 100}%` }}
                    />
                    <div
                      className="an-bar-seg closed"
                      style={{ width: `${(r.closed / maxTotal) * 100}%` }}
                    />
                  </div>
                  <span className="cd-mono an-bar-count">{r.total}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
