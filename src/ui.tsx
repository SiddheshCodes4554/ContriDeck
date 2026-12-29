import { useLayoutEffect, useRef } from 'react'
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
  Pin,
  ArrowRight,
  GitPullRequestDraft,
  Building2,
} from 'lucide-react'
import { active, ago, assess, archived, asleep, outcomes } from './engine'
import type { Item, Props } from './types'
export const nav = [
  ['overview', 'Overview', LayoutGrid],
  ['inbox', 'Action inbox', Inbox],
  ['pull-requests', 'Pull requests', GitPullRequest],
  ['issues', 'Issues', CircleDot],
  ['repositories', 'Repositories', BookMarked],
  ['discover', 'Discover', Compass],
  ['organizations', 'Organizations', Building2],
  ['analytics', 'Analytics', ChartNoAxesColumn],
  ['activity', 'Activity', Activity],
  ['insights', 'Insights', Lightbulb],
  ['programs', 'Programs', GraduationCap],
  ['goals', 'Tasks & notes', Target],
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
  useLayoutEffect(() => {
    const d = ref.current!
    d.showModal()
    // Close before React detaches the dialog so the browser can restore focus.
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
  const color =
    !action && f.owner === 'USER'
      ? f.reason === 'CI failing'
        ? 'red'
        : 'amber'
      : action && f.owner !== 'USER'
        ? i.state === 'MERGED'
          ? 'accent'
          : 'muted'
        : action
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
    <button
      className={'lineItem row ' + (action ? 'actionRow' : '')}
      data-item={i.id}
      onClick={() => p.open(i)}
    >
      <span className={'status ' + color}>
        <Icon size={18} />
      </span>
      <span className="grow">
        <strong>
          {m?.pin && <Pin />}
          {i.title}
        </strong>
        <small>
          {i.repo} {i.number ? '#' + i.number : '· Private idea'}
          {action && p.page === 'overview' && <span className="step"> · {f.next}</span>}
        </small>
      </span>
      <span className={'tag ' + color}>
        {action
          ? f.reason
          : i.type === 'issue' && m?.stage
            ? 'Personal · ' + m.stage
            : active(i) && f.owner !== 'UNKNOWN'
              ? f.reason
              : active(i) && i.review === 'APPROVED'
                ? 'Approved'
                : title(i.state)}
      </span>
      <small title={Number.isNaN(Date.parse(i.updated)) ? undefined : new Date(i.updated).toLocaleString()}>{ago(i.updated)}</small>
      {action && m?.read !== i.updated && <i className="unread" aria-label="Unread" />}
    </button>
  )
}

function SectionTitle({ label, link, run }: { label: string; link: string; run: () => void }) {
  return (
    <div className="section">
      <h3>{label}</h3>
      <button onClick={run}>
        {link}
        <ArrowRight />
      </button>
    </div>
  )
}
export function Overview(p: Props) {
  const work = p.items.filter(active),
    attention = queue(p),
    needs = new Set(attention.map((i) => i.id))
  const groups = ['Needs attention', 'Awaiting review', 'Checks running', 'Approved', 'Other open work']
  const counts = groups.map(() => 0)
  for (const i of work) {
    const { owner } = assess(i, p.prefs.meta?.[i.id])
    counts[
      needs.has(i.id)
        ? 0
        : owner === 'MAINTAINER'
          ? 1
          : owner === 'AUTOMATION'
            ? 2
            : owner !== 'USER' && i.review === 'APPROVED'
              ? 3
              : 4
    ]++
  }
  const prs = p.items.filter((i) => i.type === 'pr')
  const { merged, terminal, rate } = outcomes(prs)
  const now = new Date()
  const thisMonth = prs.filter(
    (i) =>
      i.state === 'MERGED' &&
      i.mergedAt &&
      new Date(i.mergedAt) >= new Date(now.getFullYear(), now.getMonth(), 1),
  ).length
  const repos = new Map<string, { open: number; merged: number; needs: number; last: string }>()
  for (const i of p.items) {
    const r = repos.get(i.repo) ?? { open: 0, merged: 0, needs: 0, last: i.updated }
    if (active(i)) r.open++
    if (i.state === 'MERGED') r.merged++
    if (needs.has(i.id)) r.needs++
    if (i.updated > r.last) r.last = i.updated
    repos.set(i.repo, r)
  }
  const summary = [
    ['Total PRs', prs.length, GitPullRequest, 'blue', 'All imported history', 'filter=All'],
    [
      'Open PRs',
      prs.filter(active).length,
      GitPullRequest,
      'green',
      prs.filter((i) => active(i) && i.review === 'APPROVED').length + ' approved',
      'filter=Open',
    ],
    [
      'Merged PRs',
      merged,
      GitMerge,
      'accent',
      thisMonth + ' this month',
      'filter=Merged&sort=Recently+merged',
    ],
    [
      'Awaiting review',
      prs.filter((i) => assess(i, p.prefs.meta?.[i.id]).owner === 'MAINTAINER').length,
      Clock3,
      'amber',
      'Waiting on reviewers',
      'filter=Awaiting+review',
    ],
  ] as const
  const top = [...repos]
    .filter(([, r]) => r.open || r.needs)
    .sort((a, b) => b[1].needs - a[1].needs || b[1].last.localeCompare(a[1].last))
    .slice(0, 5)
  return (
    <div className="focus">
      <section className="dashboardSummary" aria-label="Contribution summary">
        <div className="summaryGrid">
          {summary.map(([label, count, Icon, color, context, query]) => (
            <button key={label} onClick={() => p.go('pull-requests?' + query)}>
              <span>
                <Icon className={color} />
                {label}
              </span>
              <strong>{count.toLocaleString()}</strong>
              <small>{context}</small>
            </button>
          ))}
        </div>
        <div className="pulse">
          <button onClick={() => p.go('pull-requests?filter=Closed')}>
            <GitPullRequestClosed className="red" />
            <b>{terminal - merged}</b> Closed PRs
          </button>
          <button onClick={() => p.go('issues?filter=Open')}>
            <CircleDot className="blue" />
            <b>{work.filter((i) => i.type === 'issue').length}</b> Open issues
          </button>
          <button onClick={() => p.go('inbox')}>
            <Inbox className="amber" />
            <b>{attention.length}</b> Need attention
          </button>
          <span title="Merged PRs divided by all merged and closed PRs">
            <b>{rate === null ? '—' : rate + '%'}</b> Merge rate
          </span>
        </div>
      </section>
      <section>
        <SectionTitle label="Needs your attention" link="View inbox" run={() => p.go('inbox')} />
        {attention.slice(0, 5).map((i) => (
          <Line key={i.id} i={i} p={p} action />
        ))}
        {!attention.length && (
          <p className="empty">
            {p.items.length
              ? 'You’re caught up. No outstanding actions in this import.'
              : 'No contributions imported yet. Sync GitHub or explore repositories.'}
          </p>
        )}
      </section>
      <div className="pair">
        <section>
          <SectionTitle label="Open work" link="Analytics" run={() => p.go('analytics')} />
          <div className="distribution">
            {groups.map((label, n) => (
              <div key={label} className="row">
                <span>{label}</span>
                <div>
                  <i style={{ width: (100 * counts[n]) / (work.length || 1) + '%' }} />
                </div>
                <b>{counts[n]}</b>
              </div>
            ))}
          </div>
        </section>
        <section>
          <SectionTitle label="Recent progress" link="Activity" run={() => p.go('activity')} />
          <Timeline {...p} limit={3} />
        </section>
      </div>
      {!!top.length && (
        <section>
          <SectionTitle label="Active repositories" link="View all" run={() => p.go('repositories')} />
          <div className="repoSummary">
            <span>Repository</span>
            <span>Open</span>
            <span>Merged</span>
            <span>Attention</span>
          </div>
          {top.map(([name, r]) => (
            <button key={name} className="repoSummary" onClick={() => p.go('repositories?repo=' + name)}>
              <strong>
                <BookMarked />
                {name}
              </strong>
              <span>{r.open}</span>
              <span>{r.merged}</span>
              <span>{r.needs}</span>
            </button>
          ))}
        </section>
      )}
    </div>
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
              {text.replace(/^CHANGES_REQUESTED/, 'Changes requested').replace(/^APPROVED/, 'Approved')}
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
