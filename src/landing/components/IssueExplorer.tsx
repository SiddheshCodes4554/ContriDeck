import { useState } from 'react'
import { ArrowUpRight, Bookmark, Check } from 'lucide-react'
import { sampleIssues } from '../data/demonstrationData'

export default function IssueExplorer() {
  const [lang, setLang] = useState<string>('All')
  const [labelFilter, setLabelFilter] = useState<string>('All')
  const [unassignedOnly, setUnassignedOnly] = useState(false)
  const [savedIds, setSavedIds] = useState<string[]>(['iss-1'])

  const filtered = sampleIssues.filter((iss) => {
    if (lang !== 'All' && iss.language !== lang) return false
    if (labelFilter !== 'All' && !iss.labels.includes(labelFilter)) return false
    if (unassignedOnly && iss.assigned) return false
    return true
  })

  const toggleSave = (id: string) =>
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  return (
    <section className="cd-chapter-band" id="discover" aria-labelledby="discover-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-chapter-head">
          <span className="cd-chapter-label">CHAPTER 06 · ISSUE DISCOVERY · SAMPLE RECORDS</span>
          <h2 id="discover-title" className="cd-section-h2">
            Find something worth working on.
          </h2>
          <p className="cd-section-sub">
            Filter open issues by language, label, and assignment status. Save promising opportunities
            into your workspace instead of losing them in browser bookmarks.
          </p>
        </div>

        <div className="iss-filters">
          <div className="iss-group" role="group" aria-label="Filter by language">
            {['All', 'TypeScript', 'Python', 'Rust', 'JavaScript'].map((l) => (
              <button
                key={l}
                type="button"
                className={lang === l ? 'active' : ''}
                onClick={() => setLang(l)}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="iss-group" role="group" aria-label="Filter by label">
            {['All', 'good first issue', 'help wanted'].map((lb) => (
              <button
                key={lb}
                type="button"
                className={labelFilter === lb ? 'active' : ''}
                onClick={() => setLabelFilter(lb)}
              >
                {lb}
              </button>
            ))}
          </div>
          <label className="iss-check">
            <input
              type="checkbox"
              checked={unassignedOnly}
              onChange={(e) => setUnassignedOnly(e.target.checked)}
            />
            <span>Unassigned only</span>
          </label>
        </div>

        <div className="iss-list">
          {filtered.map((iss) => {
            const saved = savedIds.includes(iss.id)
            return (
              <div key={iss.id} className="iss-row">
                <div className="iss-main">
                  <div className="iss-meta">
                    <span className="cd-mono">{iss.repo} #{iss.number}</span>
                    <span className="cd-mono">{iss.language}</span>
                    <span className="cd-mono">{iss.assigned ? 'Assigned' : 'Unassigned'}</span>
                  </div>
                  <h3>{iss.title}</h3>
                  <p>{iss.summary}</p>
                  <div className="iss-labels">
                    {iss.labels.map((lb) => (
                      <span key={lb}>{lb}</span>
                    ))}
                  </div>
                </div>
                <div className="iss-actions">
                  <button
                    type="button"
                    className={`cd-btn-secondary ${saved ? 'is-saved' : ''}`}
                    onClick={() => toggleSave(iss.id)}
                  >
                    {saved ? <Check /> : <Bookmark />}
                    {saved ? 'Saved' : 'Save'}
                  </button>
                  <a href="/demo/discover" className="cd-btn-ghost">
                    Demo <ArrowUpRight />
                  </a>
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <p className="iss-empty">No sample issues match those filters. Try clearing one filter.</p>
          )}
        </div>
      </div>
    </section>
  )
}
