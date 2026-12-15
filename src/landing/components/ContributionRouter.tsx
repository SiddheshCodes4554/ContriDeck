import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  CircleX,
  GitBranch,
  GitMerge,
  GitPullRequest,
  MessageSquareText,
  RotateCcw,
  SlidersHorizontal,
  TriangleAlert,
} from 'lucide-react'
import { assess, ago } from '../../engine'
import type { Item } from '../../types'
import { routerSamples } from '../data/demonstrationData'

type FilterKind = 'all' | 'action' | 'waiting' | 'merged'

export default function ContributionRouter() {
  const [items, setItems] = useState<Item[]>(routerSamples)
  const [organized, setOrganized] = useState(false)
  const [filter, setFilter] = useState<FilterKind>('all')
  const [selectedId, setSelectedId] = useState<string>(routerSamples[0].id)
  const [selectedRepo, setSelectedRepo] = useState<string>('all')

  const assessed = useMemo(
    () =>
      items.map((item) => ({
        item,
        assessment: assess(item),
      })),
    [items],
  )

  const visible = useMemo(() => {
    let list = assessed.filter(({ item, assessment }) => {
      if (selectedRepo !== 'all' && item.repo !== selectedRepo) return false
      if (filter === 'action') return assessment.owner === 'USER'
      if (filter === 'waiting')
        return item.state === 'OPEN' && assessment.owner !== 'USER'
      if (filter === 'merged') return item.state === 'MERGED'
      return true
    })

    if (organized) {
      list = [...list].sort((a, b) => {
        const aMerged = a.item.state === 'MERGED' ? 1 : 0
        const bMerged = b.item.state === 'MERGED' ? 1 : 0
        if (aMerged !== bMerged) return aMerged - bMerged
        return b.assessment.score - a.assessment.score
      })
    }
    return list
  }, [assessed, filter, organized, selectedRepo])

  const activeEntry =
    assessed.find((e) => e.item.id === selectedId) || visible[0] || assessed[0]

  const resolveSelected = () => {
    const target = activeEntry.item
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== target.id) return it
        if (it.ci === 'FAILING') {
          return {
            ...it,
            ci: 'PASSING',
            updated: new Date().toISOString(),
            events: [
              {
                at: new Date().toISOString(),
                actor: 'you',
                text: 'Pushed fix; CI checks are now passing.',
                url: it.url,
              },
            ],
          }
        }
        if (it.review === 'CHANGES_REQUESTED' || it.threads) {
          return {
            ...it,
            review: 'APPROVED',
            threads: 0,
            updated: new Date().toISOString(),
            events: [
              {
                at: new Date().toISOString(),
                actor: 'maintainer',
                text: 'Requested changes addressed and approved.',
                url: it.url,
              },
            ],
          }
        }
        if (it.merge === 'CONFLICTING') {
          return {
            ...it,
            merge: 'MERGEABLE',
            updated: new Date().toISOString(),
            events: [
              {
                at: new Date().toISOString(),
                actor: 'you',
                text: 'Rebased onto main; merge conflicts resolved.',
                url: it.url,
              },
            ],
          }
        }
        return {
          ...it,
          state: 'MERGED',
          review: 'APPROVED',
          mergedAt: new Date().toISOString(),
          updated: new Date().toISOString(),
          events: [
            {
              at: new Date().toISOString(),
              actor: 'maintainer',
              text: 'Merged into default branch.',
              url: it.url,
            },
          ],
        }
      }),
    )
  }

  const simulateIncomingFailure = () => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === 'sample-rust-9914'
          ? {
              ...it,
              ci: 'FAILING',
              updated: new Date().toISOString(),
              events: [
                {
                  at: new Date().toISOString(),
                  actor: 'rust-ci',
                  text: 'New incoming event: tidy formatting check failed.',
                  url: it.url,
                },
              ],
            }
          : it,
      ),
    )
    setSelectedId('sample-rust-9914')
  }

  const resetSample = () => {
    setItems(routerSamples)
    setOrganized(false)
    setFilter('all')
    setSelectedRepo('all')
    setSelectedId(routerSamples[0].id)
  }

  const actionCount = assessed.filter((a) => a.assessment.owner === 'USER').length
  const waitingCount = assessed.filter(
    (a) => a.item.state === 'OPEN' && a.assessment.owner !== 'USER',
  ).length
  const mergedCount = assessed.filter((a) => a.item.state === 'MERGED').length

  return (
    <section className="cd-router-section" id="router" aria-labelledby="router-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-router-head">
          <div>
            <span className="cd-chapter-label">SIGNATURE INTERACTION · ILLUSTRATIVE SAMPLE EVENTS</span>
            <h2 id="router-title" className="cd-section-h2">
              Eight repositories. One contribution router.
            </h2>
            <p className="cd-section-sub">
              Watch scattered GitHub events route into an organized action inbox using contriDeck’s
              assessment engine. Click any repository, filter by state, or simulate resolving a blocker.
            </p>
          </div>

          <div className="cd-router-controls">
            <button
              type="button"
              className={`cd-btn-primary ${organized ? 'is-organized' : ''}`}
              onClick={() => setOrganized((v) => !v)}
              aria-pressed={organized}
            >
              <SlidersHorizontal />
              {organized ? 'Organized by priority' : 'Organize contributions'}
            </button>
            <button type="button" className="cd-btn-secondary" onClick={simulateIncomingFailure}>
              Simulate CI event
            </button>
            <button
              type="button"
              className="cd-btn-ghost"
              onClick={resetSample}
              title="Reset sample data"
            >
              <RotateCcw /> Reset
            </button>
          </div>
        </div>

        <div className="cd-router-filter-bar">
          <div className="cd-filter-pills" role="group" aria-label="Filter contribution status">
            {(
              [
                ['all', `All (${items.length})`],
                ['action', `Needs you (${actionCount})`],
                ['waiting', `Waiting (${waitingCount})`],
                ['merged', `Merged (${mergedCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={filter === key ? 'active' : ''}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="cd-repo-filter">
            <label htmlFor="router-repo-select">Repository:</label>
            <select
              id="router-repo-select"
              value={selectedRepo}
              onChange={(e) => setSelectedRepo(e.target.value)}
            >
              <option value="all">All 8 repositories</option>
              {routerSamples.map((r) => (
                <option key={r.id} value={r.repo}>
                  {r.repo}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={`cd-router-machine ${organized ? 'organized' : 'scattered'}`}>
          {/* Left: SVG Branch Paths + Source Records */}
          <div className="cd-router-streams">
            <svg
              className="cd-router-svg"
              viewBox="0 0 120 480"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line x1="20" y1="20" x2="20" y2="460" stroke="#D4D4CB" strokeWidth="1.5" />
              {visible.map(({ item, assessment }, i) => {
                const yEnd = 30 + i * 58
                const yStart = organized ? 120 : yEnd
                const isSelected = item.id === activeEntry.item.id
                const strokeColor =
                  item.state === 'MERGED'
                    ? '#6B4EFF'
                    : assessment.owner === 'USER'
                      ? '#E9431F'
                      : '#7D7F7A'
                return (
                  <g key={item.id}>
                    <circle cx="20" cy={yStart} r={isSelected ? 4 : 3} fill={strokeColor} />
                    <path
                      d={`M 20 ${yStart} C 68 ${yStart}, 56 ${yEnd}, 120 ${yEnd}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      strokeDasharray={organized ? 'none' : '5 4'}
                      opacity={isSelected ? 1 : organized && assessment.owner !== 'USER' ? 0.35 : 0.75}
                      className="cd-branch-path"
                    />
                  </g>
                )
              })}
            </svg>

            <div className="cd-router-list" role="listbox" aria-label="Sample contribution events">
              {visible.map(({ item, assessment }) => {
                const isSelected = item.id === activeEntry.item.id
                const needsUser = assessment.owner === 'USER'
                const isMerged = item.state === 'MERGED'
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`cd-router-record ${isSelected ? 'selected' : ''} ${
                      organized && !needsUser && !isMerged ? 'deemphasized' : ''
                    } ${isMerged ? 'merged-item' : ''}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span className="rec-icon">
                      {isMerged ? (
                        <GitMerge className="st-merged" />
                      ) : item.ci === 'FAILING' ? (
                        <CircleX className="st-fail" />
                      ) : item.review === 'CHANGES_REQUESTED' ? (
                        <MessageSquareText className="st-warn" />
                      ) : item.merge === 'CONFLICTING' ? (
                        <TriangleAlert className="st-warn" />
                      ) : item.type === 'issue' ? (
                        <CircleDot className="st-ok" />
                      ) : (
                        <GitPullRequest className="st-wait" />
                      )}
                    </span>

                    <div className="rec-body">
                      <div className="rec-meta">
                        <span className="cd-mono">{item.repo}</span>
                        <span className="cd-mono">#{item.number}</span>
                        <span className="cd-mono">{ago(item.updated)}</span>
                      </div>
                      <strong className="rec-title">{item.title}</strong>
                    </div>

                    <div className="rec-status">
                      <span
                        className={`cd-status-badge ${
                          isMerged ? 'merged' : needsUser ? 'action' : 'waiting'
                        }`}
                      >
                        {assessment.reason}
                      </span>
                      {organized && (
                        <span className="cd-mono rec-priority">{assessment.priority}</span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right: Live Evidence & Assessment Inspector */}
          <aside className="cd-router-inspector" aria-label="Selected contribution evidence">
            <div className="insp-header">
              <span className="cd-mono">
                <GitBranch /> {activeEntry.item.repo} #{activeEntry.item.number}
              </span>
              <span
                className={`cd-status-badge ${
                  activeEntry.item.state === 'MERGED'
                    ? 'merged'
                    : activeEntry.assessment.owner === 'USER'
                      ? 'action'
                      : 'waiting'
                }`}
              >
                {activeEntry.assessment.priority} · {activeEntry.assessment.reason}
              </span>
            </div>

            <h3 className="insp-title">{activeEntry.item.title}</h3>

            <dl className="insp-facts">
              <div>
                <dt>Owner</dt>
                <dd className="cd-mono">{activeEntry.assessment.owner}</dd>
              </div>
              <div>
                <dt>CI checks</dt>
                <dd className="cd-mono">{activeEntry.item.ci || 'PASSING'}</dd>
              </div>
              <div>
                <dt>Review</dt>
                <dd className="cd-mono">{activeEntry.item.review || 'OPEN'}</dd>
              </div>
              <div>
                <dt>Mergeable</dt>
                <dd className="cd-mono">{activeEntry.item.merge || 'MERGEABLE'}</dd>
              </div>
            </dl>

            <div className="insp-evidence">
              <span className="cd-mono">LATEST EVIDENCE</span>
              <p>{activeEntry.item.events?.[0]?.text || 'No recent events recorded.'}</p>
            </div>

            <div className="insp-next">
              <span className="cd-mono">SUGGESTED NEXT STEP</span>
              <p>{activeEntry.assessment.next}</p>
            </div>

            <div className="insp-actions">
              {activeEntry.item.state !== 'MERGED' && (
                <button type="button" className="cd-btn-primary" onClick={resolveSelected}>
                  <CheckCircle2 />
                  {activeEntry.assessment.owner === 'USER'
                    ? 'Simulate resolving blocker'
                    : 'Simulate merge'}
                </button>
              )}
              <a href="/demo/inbox" className="cd-btn-secondary">
                Open in demo <ArrowUpRight />
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
