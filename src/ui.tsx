import { useEffect, useRef } from 'react'
import {
  LayoutGrid,
  Inbox,
  GitPullRequest,
  CircleDot,
  BookMarked,
  Compass,
  ChartNoAxesColumn,
  Activity,
  Lightbulb,
  GraduationCap,
  Target,
  BriefcaseBusiness,
  Settings,
  Bell,
  Keyboard,
  X,
  GitMerge,
  TriangleAlert,
  Clock3,
  GitPullRequestArrow,
  MessageSquare,
  GitPullRequestClosed,
  CircleX,
  ArrowUpRight,
  ArrowRight,
  GitPullRequestDraft,
} from 'lucide-react'
import { active, ago, assess, archived, asleep } from './engine'
import type { Item, Props } from './types'
export const nav = [
  ['overview', 'Overview', LayoutGrid],
  ['inbox', 'Action inbox', Inbox],
  ['pull-requests', 'Pull requests', GitPullRequest],
  ['issues', 'Issues', CircleDot],
  ['repositories', 'Repositories', BookMarked],
  ['discover', 'Discover', Compass],
  ['analytics', 'Analytics', ChartNoAxesColumn],
  ['activity', 'Activity', Activity],
  ['insights', 'Insights', Lightbulb],
  ['programs', 'Programs', GraduationCap],
  ['goals', 'Goals', Target],
  ['portfolio', 'Portfolio', BriefcaseBusiness],
  ['settings', 'Settings', Settings],
  ['notifications', 'Notifications', Bell],
  ['help', 'Shortcuts', Keyboard],
] as const
export const title = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (c) => c.toUpperCase())
export const Brand = () => (
  <a href="/" className="brand row">
    <img src="/deck.svg" width="30" alt="" />
    contriDeck
  </a>
)
export function Modal({
  children,
  close,
  wide = false,
}: {
  children: React.ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'drawer' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inner">
        <button aria-label="Close" className="x icon" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export function queue({ items, prefs: { meta = {} } }: Pick<Props, 'items' | 'prefs'>) {
  return items
    .filter((i) => assess(i, meta[i.id]).owner === 'USER' && !archived(i, meta[i.id]) && !asleep(meta[i.id]))
    .sort(
      (a, b) =>
        Number(!!meta[b.id]?.pin) - Number(!!meta[a.id]?.pin) ||
        assess(b, meta[b.id]).score - assess(a, meta[a.id]).score ||
        b.updated.localeCompare(a.updated),
    )
}
export function Line({ p, i, action = false }: { p: Props; i: Item; action?: boolean }) {
  const m = p.prefs.meta?.[i.id],
    f = assess(i, m)
  const Icon = action
    ? ({
        'Changes requested': GitPullRequestArrow,
        'CI failing': CircleX,
        'Merge conflict': TriangleAlert,
        'Assigned to you': CircleDot,
        'Follow-up due': Clock3,
      }[f.reason] ?? MessageSquare)
    : i.type === 'issue'
      ? CircleDot
      : i.state === 'DRAFT'
        ? GitPullRequestDraft
        : i.state === 'MERGED'
          ? GitMerge
          : i.state === 'CLOSED'
            ? GitPullRequestClosed
            : GitPullRequest
  const color = action
    ? f.reason === 'CI failing'
      ? 'red'
      : f.priority === 'Normal'
        ? 'blue'
        : 'amber'
    : i.state === 'MERGED'
      ? 'accent'
      : i.state === 'CLOSED'
        ? 'red'
        : active(i)
          ? 'green'
          : 'muted'
  return (
    <button className="lineItem row" data-item={i.id} onClick={() => p.open(i)}>
      <span className={'status ' + color}>
        <Icon size={18} />
      </span>
      <span className="grow">
        <strong>
          {m?.pin ? '★ ' : ''}
          {i.title}
        </strong>
        <small>
          {i.repo} {i.number ? '#' + i.number : '· Private idea'} ·{' '}
          {action ? f.next : m?.stage || title(i.state)}
        </small>
      </span>
      <span className={'tag ' + color}>
        {action ? f.reason : i.state === 'OPEN' ? f.reason : title(i.state)}
      </span>
      <small>{ago(i.updated)}</small>
    </button>
  )
}
export function Metrics(p: Props) {
  const prs = p.items.filter((i) => i.type === 'pr'),
    issues = p.items.filter((i) => i.type === 'issue')
  const sets = [
    ['Open PRs', GitPullRequest, 'green', prs.filter(active), 'pull-requests?filter=Open'],
    [
      'Merged PRs',
      GitMerge,
      'accent',
      prs.filter((i) => i.state === 'MERGED'),
      'pull-requests?filter=Merged',
    ],
    ['Open issues', CircleDot, 'blue', issues.filter(active), 'issues?filter=Open'],
    ['Needs action', Inbox, 'amber', queue(p), 'inbox'],
  ] as const
  return (
    <div className="metrics">
      {sets.map(([name, Icon, c, rows, link]) => {
        const series = Array.from(
          { length: 14 },
          (_, j) =>
            rows.filter(
              (i) =>
                Math.floor(
                  (Date.now() - Date.parse(name === 'Merged PRs' ? i.mergedAt || i.updated : i.updated)) /
                    86400000,
                ) ===
                13 - j,
            ).length,
        )
        const points = series.map((n, j) => j * 7 + ',' + (29 - (25 * n) / Math.max(...series, 1))).join(' ')
        return (
          <button key={name} className="panel" onClick={() => p.go(link)}>
            <span className="row">
              <Icon className={c} />
              {name}
            </span>
            <b>{rows.length}</b>
            <svg className={c} viewBox="0 0 91 33" aria-label="Last updates by day">
              <title>Last updates per day, oldest first · {series.join(', ')}</title>
              <defs>
                <linearGradient id={c} x2="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity=".32" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon fill={'url(#' + c + ')'} points={'0,33 ' + points + ' 91,33'} />
              <polyline
                points={points}
                fill="none"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.6"
              />
            </svg>
          </button>
        )
      })}
    </div>
  )
}
export function Overview(p: Props) {
  const q = queue(p),
    waiting = p.items.filter((i) => assess(i).owner === 'MAINTAINER')
  const repos = [...new Set(p.items.map((i) => i.repo))]
  const goals = p.prefs.goals ?? []
  return (
    <>
      <Metrics {...p} />
      <div className="split">
        <div className="panel">
          <div className="section">
            <h3>
              <Inbox />
              Needs your attention <span className="count">{q.length}</span>
            </h3>
            <button onClick={() => p.go('inbox')}>
              View inbox <ArrowRight />
            </button>
          </div>
          {q.slice(0, 5).map((i) => (
            <Line key={i.id} p={p} i={i} action />
          ))}
          {!q.length && <p>No confirmed actions. Check sync coverage in Settings.</p>}
        </div>
        <div className="panel">
          <div className="section">
            <h3>
              <BookMarked />
              Active repositories
            </h3>
            <button aria-label="View repositories" onClick={() => p.go('repositories')}>
              <ArrowUpRight />
            </button>
          </div>
          {repos.slice(0, 5).map((r, k) => (
            <button className="repoLine" key={r} onClick={() => p.go('repositories?repo=' + r)}>
              <span className={'tile ' + ['accent', 'blue', 'green', 'amber', 'red'][k]}>
                {r[0].toUpperCase()}
              </span>
              <strong>{r.split('/')[1]}</strong>
              <small>
                {p.items.filter((i) => i.repo === r && i.type === 'pr' && active(i)).length} open PRs
              </small>
            </button>
          ))}
          {!repos.length && <p>No imported repositories.</p>}
        </div>
      </div>
      <div className="row wrap">
        <button className="btn" onClick={() => p.go('pull-requests?filter=Awaiting+review')}>
          {waiting.length} awaiting review
        </button>
        <button className="btn" onClick={() => p.go('repositories')}>
          {repos.length} repositories
        </button>
        {goals.length > 0 && (
          <button className="btn" onClick={() => p.go('goals')}>
            {goals.filter((g) => g.done).length} / {goals.length} goals complete
          </button>
        )}
      </div>
      <div className="panel">
        <div className="section">
          <h3>
            <Activity />
            Recent activity
          </h3>
          <button onClick={() => p.go('activity')}>
            View all <ArrowRight />
          </button>
        </div>
        <Timeline {...p} limit={5} />
      </div>
    </>
  )
}
export function Timeline(p: Props & { limit?: number }) {
  const events = p.items
    .flatMap((i) => [
      { at: i.created, text: 'Opened', actor: i.author || '', i },
      ...(i.events ?? []).map((e) => ({ ...e, i })),
      ...(!active(i) && i.state !== 'UNKNOWN'
        ? [
            {
              at: i.mergedAt || i.updated,
              text: title(i.state) + (i.mergedAt ? '' : ' · last update'),
              actor: '',
              i,
            },
          ]
        : []),
    ])
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, p.limit ?? 200)
  return (
    <>
      {events.map(({ i, at, text, actor }, k) => (
        <button className="lineItem row" key={k} onClick={() => p.open(i)}>
          <Activity className="accent" />
          <span className="grow">
            <strong>
              {actor && actor + ' · '}
              {text}
            </strong>
            <small>
              {i.repo} #{i.number} · {i.title}
            </small>
          </span>
          <small>{ago(at)}</small>
        </button>
      ))}
      {!events.length && <p>No imported activity yet.</p>}
    </>
  )
}
