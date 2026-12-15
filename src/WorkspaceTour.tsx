import { useState } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Check,
  GitBranch,
  GitMerge,
  CircleDot,
  Inbox,
  GitPullRequest,
  TriangleAlert,
  MessageSquareText,
  CircleX,
  ChevronLeft,
} from 'lucide-react'
import { seed } from './demo'
import { nav, queue } from './ui'
import type { Item } from './types'
import { active, ago, assess } from './engine'
const items = seed()
const actions = queue({ items, prefs: {} })
const prs = items.filter((i) => i.type === 'pr' && active(i))
const issues = items.filter((i) => i.type === 'issue' && active(i))
const merged = items.filter((i) => i.state === 'MERGED')
const groups = [
  { label: 'Open PRs', Icon: GitPullRequest, style: 'green', rows: prs, view: 2 },
  { label: 'Merged PRs', Icon: GitMerge, style: 'accent', rows: merged, view: 4 },
  { label: 'Open issues', Icon: CircleDot, style: 'blue', rows: issues, view: 3 },
  { label: 'Needs action', Icon: Inbox, style: 'amber', rows: actions, view: 1 },
]
const recent = [...items].sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated)).slice(0, 12)
const pages = [recent, actions, prs, issues, merged]
function Sparkline({ rows }: { rows: Item[] }) {
  // Group creation dates into fourteen intervals over the range of this sample.
  const times = rows.map((i) => Date.parse(i.created)),
    min = Math.min(...times),
    span = Math.max(...times) - min
  const counts = Array.from({ length: 14 }, () => 0)
  for (const t of times) counts[Math.min(13, Math.floor(((t - min) * 14) / (span || 1)))]++
  const points = counts.map((n, j) => j * 7 + ',' + (30 - (25 * n) / Math.max(...counts, 1))).join(' ')
  return (
    <svg aria-hidden className="tour-graph" viewBox="0 0 91 34">
      <polygon points={'0,34 ' + points + ' 91,34'} fill="currentColor" opacity=".085" />
      <polyline
        pathLength="1"
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
    </svg>
  )
}
function Status({ item }: { item: Item }) {
  const { reason } = assess(item)
  const [Icon, color] =
    item.state === 'MERGED'
      ? [GitMerge, 'accent']
      : item.ci === 'FAILING'
        ? [CircleX, 'red']
        : item.review === 'CHANGES_REQUESTED'
          ? [MessageSquareText, 'amber']
          : item.merge === 'CONFLICTING'
            ? [TriangleAlert, 'amber']
            : item.type === 'issue'
              ? [CircleDot, 'green']
              : [GitPullRequest, 'blue']
  const text = reason === 'No confirmed action' ? 'Open' : reason
  return (
    <span className={'tour-status ' + color}>
      <Icon />
      {text}
    </span>
  )
}
export default function WorkspaceTour() {
  const [page, choose] = useState(0),
    [offset, move] = useState(0),
    [selected, select] = useState(0)
  const pick = (n: number) => {
    choose(n)
    move(0)
    select(0)
  }
  const rows = pages[page],
    current = rows[selected],
    status = assess(current)
  const body = current.events?.[0]?.text.replace(/^CHANGES_REQUESTED - /, '')
  const open = '/demo/overview?item=' + current.id
  const trackGlow = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
  }
  return (
    <section
      className="tour reveal"
      id="product"
      aria-label="Interactive sample workspace"
      onPointerMove={trackGlow}
    >
      <div className="tour-shell">
        <div className="tour-bar">
          <div className="tour-nav" role="group" aria-label="Preview views">
            {nav.slice(0, 4).map(([key, label, I], n) => (
              <button key={key} aria-pressed={page === n || (n === 2 && page === 4)} onClick={() => pick(n)}>
                <I />
                <span>{label}</span>
                {n === 1 && <b>{actions.length}</b>}
              </button>
            ))}
          </div>
          <small className="sample-id">Sample data</small>
          <a href="/demo" className="full-demo">
            Open demo <ArrowUpRight />
          </a>
        </div>
        <div className="tour-interior">
          <div className="tour-stats">
            {groups.map(({ label, Icon, style, rows, view }) => (
              <button
                className={'tour-stat ' + style}
                aria-pressed={page === view}
                onClick={() => pick(view)}
                key={label}
              >
                <span>
                  <Icon />
                  {label}
                </span>
                <strong>{rows.length}</strong>
                <Sparkline rows={rows} />
              </button>
            ))}
          </div>
          <div className="tour-bottom">
            <div className="tour-list">
              <div className="tour-heading">
                <h3>
                  {
                    [
                      'Recent activity',
                      'Action inbox',
                      'Open pull requests',
                      'Open issues',
                      'Merged pull requests',
                    ][page]
                  }
                </h3>
                <div className="row">
                  <small>
                    {offset + 1}–{Math.min(offset + 4, rows.length)} of {rows.length}
                  </small>
                  <button
                    aria-label="Previous items"
                    disabled={!offset}
                    onClick={() => {
                      move(offset - 4)
                      select(offset - 4)
                    }}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    aria-label="Next items"
                    disabled={offset + 4 >= rows.length}
                    onClick={() => {
                      move(offset + 4)
                      select(offset + 4)
                    }}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </div>
              <div key={page + '-' + offset} className="tour-rows">
                {rows.slice(offset, offset + 4).map((i, n) => {
                  const Icon =
                    i.type === 'issue' ? CircleDot : i.state === 'MERGED' ? GitMerge : GitPullRequest
                  return (
                    <button
                      key={i.id}
                      aria-pressed={current === i}
                      className="tour-row"
                      onClick={() => select(offset + n)}
                    >
                      <Icon className={i.state === 'MERGED' ? 'accent' : 'green'} />
                      <span className="grow">
                        <strong>{i.title}</strong>
                        <small>
                          {i.repo} #{i.number} · {ago(i.updated)}
                        </small>
                      </span>
                      <Status item={i} />
                      <ChevronRight />
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="tour-evidence" aria-live="polite">
              <div className="tour-heading">
                <h3>
                  <GitBranch />
                  Contribution details
                </h3>
              </div>
              <div className="tour-detail" key={current.id}>
                <Status item={current} />
                <p>{body}</p>
                <strong>
                  <Check />
                  Next step
                </strong>
                <p>{status.next}</p>
                <a href={open}>
                  Inspect in demo <ArrowRight />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
