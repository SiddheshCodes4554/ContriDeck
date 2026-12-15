import { useMemo, useState } from 'react'
import { ArrowUpRight, Bookmark, Check, Compass, ShieldCheck, Sliders, ChartNoAxesColumn } from 'lucide-react'
import { assess, outcomes } from '../../engine'
import { allAnalyticsSamples, anchorItem, sampleDiscoveryIssues } from '../data/storyData'

export default function CobaltCapabilities() {
  // Interactive Card 1: Priority rule tester
  const [ciFail, setCiFail] = useState(true)
  const [changesReq, setChangesReq] = useState(true)
  const [conflict, setConflict] = useState(false)

  const ruleResult = assess({
    ...anchorItem,
    ci: ciFail ? 'FAILING' : 'PASSING',
    review: changesReq ? 'CHANGES_REQUESTED' : 'REVIEW_REQUIRED',
    merge: conflict ? 'CONFLICTING' : 'MERGEABLE',
  })

  // Interactive Card 2: Real outcomes() cohort toggle
  const [onlyMergedRepo, setOnlyMergedRepo] = useState<'all' | 'vercel/next.js' | 'nodejs/node'>('all')
  const cohortRows = useMemo(
    () =>
      onlyMergedRepo === 'all'
        ? allAnalyticsSamples
        : allAnalyticsSamples.filter((i) => i.repo === onlyMergedRepo),
    [onlyMergedRepo],
  )
  const cohortStats = useMemo(() => outcomes(cohortRows), [cohortRows])

  // Interactive Card 3: Issue discovery filter
  const [lang, setLang] = useState<'All' | 'TypeScript' | 'Python'>('All')
  const [savedIds, setSavedIds] = useState<string[]>(['disc-1'])
  const visibleIssues = sampleDiscoveryIssues.filter((i) => lang === 'All' || i.lang === lang)

  return (
    <section className="mk-cap-section" id="capabilities" aria-labelledby="mk-cap-title" data-reveal>
      <div className="mk-wrap">
        <div className="mk-center-head">
          <span className="mk-eyebrow-tag">
            <Sliders /> WORKSPACE CAPABILITIES
          </span>
          <h2 id="mk-cap-title" className="mk-h2">
            Built around real contribution mechanics.
          </h2>
          <p className="mk-sub">
            Test the prioritization engine, inspect sample merge velocity, and filter discoverable
            issues—all powered by the same logic inside the workspace.
          </p>
        </div>

        {/* COBALT-FRAMED 3-CARD INTERACTIVE STAGE */}
        <div className="mk-cobalt-stage">
          <div className="mk-cobalt-grid">
            {/* Card 1: Rule Tester */}
            <article className="mk-cap-card">
              <div className="mk-cap-mini dark">
                <div className="mk-mini-head mk-mono">
                  <span>PRIORITY RULES</span>
                  <span className="mk-mini-pill">{ruleResult.priority}</span>
                </div>
                <div className="mk-mini-toggles">
                  <button
                    type="button"
                    className={changesReq ? 'on' : ''}
                    onClick={() => setChangesReq((v) => !v)}
                  >
                    Changes requested
                  </button>
                  <button
                    type="button"
                    className={ciFail ? 'on' : ''}
                    onClick={() => setCiFail((v) => !v)}
                  >
                    CI failing
                  </button>
                  <button
                    type="button"
                    className={conflict ? 'on' : ''}
                    onClick={() => setConflict((v) => !v)}
                  >
                    Merge conflict
                  </button>
                </div>
                <div className="mk-mini-verdict">
                  <span className="mk-mono">Owner: {ruleResult.owner}</span>
                  <strong>{ruleResult.reason}</strong>
                </div>
              </div>
              <div className="mk-cap-foot">
                <h3>Deterministic Action Inbox</h3>
                <p>Separates review requests and failing checks from PRs waiting on maintainers.</p>
                <a href="/demo/inbox">
                  Open Action Inbox <ArrowUpRight />
                </a>
              </div>
            </article>

            {/* Card 2: Merge Velocity */}
            <article className="mk-cap-card">
              <div className="mk-cap-mini dark">
                <div className="mk-mini-head mk-mono">
                  <span>OUTCOME ANALYTICS</span>
                  <ChartNoAxesColumn />
                </div>
                <div className="mk-mini-tabs">
                  {(['all', 'vercel/next.js', 'nodejs/node'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={onlyMergedRepo === r ? 'on' : ''}
                      onClick={() => setOnlyMergedRepo(r)}
                    >
                      {r === 'all' ? 'All repos' : r.split('/')[1]}
                    </button>
                  ))}
                </div>
                <div className="mk-mini-stats">
                  <div>
                    <span className="mk-mono">MERGE RATE</span>
                    <strong>{cohortStats.rate !== null ? `${cohortStats.rate}%` : '—'}</strong>
                  </div>
                  <div>
                    <span className="mk-mono">MEDIAN TIME</span>
                    <strong>
                      {cohortStats.median !== null ? `${cohortStats.median.toFixed(1)}d` : '—'}
                    </strong>
                  </div>
                </div>
              </div>
              <div className="mk-cap-foot">
                <h3>Cohort Merge Analytics</h3>
                <p>Compare merge rates and turnaround times across the repositories you return to.</p>
                <a href="/demo/analytics">
                  Compare time to merge <ArrowUpRight />
                </a>
              </div>
            </article>

            {/* Card 3: Issue Discovery */}
            <article className="mk-cap-card">
              <div className="mk-cap-mini dark">
                <div className="mk-mini-head mk-mono">
                  <span>ISSUE DISCOVERY</span>
                  <Compass />
                </div>
                <div className="mk-mini-tabs">
                  {(['All', 'TypeScript', 'Python'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      className={lang === l ? 'on' : ''}
                      onClick={() => setLang(l)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <ul className="mk-mini-issues">
                  {visibleIssues.map((iss) => {
                    const saved = savedIds.includes(iss.id)
                    return (
                      <li key={iss.id}>
                        <div>
                          <span className="mk-mono">
                            {iss.repo} #{iss.num}
                          </span>
                          <strong>{iss.title}</strong>
                        </div>
                        <button
                          type="button"
                          aria-label={saved ? `Unsave ${iss.title}` : `Save ${iss.title}`}
                          className={saved ? 'saved' : ''}
                          onClick={() =>
                            setSavedIds((p) =>
                              p.includes(iss.id) ? p.filter((x) => x !== iss.id) : [...p, iss.id],
                            )
                          }
                        >
                          {saved ? <Check /> : <Bookmark />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
              <div className="mk-cap-foot">
                <h3>Issue & GSoC Preparation</h3>
                <p>Save promising unassigned issues and track organization prep notes privately.</p>
                <a href="/demo/discover">
                  Find an unassigned issue <ArrowUpRight />
                </a>
              </div>
            </article>
          </div>
        </div>

        {/* 3 COLOR-BORDERED TRUST & SCOPE STRIP (Inspired by Reference 1) */}
        <div className="mk-scope-strip" aria-label="Product transparency and scope">
          <div className="mk-scope-card border-coral">
            <span className="mk-mono">
              <ShieldCheck /> PUBLIC SCOPES ONLY
            </span>
            <p>
              Reads public authored PRs, public issues, and open assigned issues. Never posts,
              merges, or touches private repositories.
            </p>
          </div>
          <div className="mk-scope-card border-gold">
            <span className="mk-mono">LOCAL & PRIVATE NOTES</span>
            <p>
              Notes, pins, snoozes, and GSoC prep stay inside your workspace—never posted as GitHub
              comments.
            </p>
          </div>
          <div className="mk-scope-card border-emerald">
            <span className="mk-mono">NO AI · NO EMAIL SPAM</span>
            <p>
              Deterministic rules assess your contributions transparently. Export or delete your
              workspace anytime in Settings.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
