import { useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  Bell,
  Check,
  Clock3,
  CircleDot,
  Copy,
  GitPullRequest,
  MessagesSquare,
} from 'lucide-react'
import { active, ago, days } from './engine'
import { bot, feedback, followUp, health, stateOf } from './prSignals'
import Markdown from './Markdown'
import type { Conversation, Item, Meta, Props } from './types'
import './health.css'

export const centers = [
  ['health', 'PR health', Activity],
  ['reviews', 'Review tracker', MessagesSquare],
  ['follow-ups', 'Follow-ups', Bell],
] as const
const label = (s = 'Unknown') => s[0] + s.slice(1).toLowerCase().replaceAll('_', ' ')
const date = (v: string | number) =>
  new Date(v).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
function Source({ url }: { url?: string }) {
  return url?.startsWith('https://github.com/') ? (
    <a className="accent" href={url} target="_blank" rel="noreferrer">
      GitHub <ArrowUpRight />
    </a>
  ) : null
}
type Row = { p: Props; i: Item }
function change({ p, i }: Row, patch: Partial<Meta>) {
  p.save({ meta: { ...p.prefs.meta, [i.id]: { ...p.prefs.meta?.[i.id], ...patch } } })
}
function Identity({ p, i }: Row) {
  const Kind = i.type === 'pr' ? GitPullRequest : CircleDot
  return (
    <button className="healthIdentity" data-item={i.id} onClick={() => p.open(i)}>
      <Kind />
      <span>
        <strong>{i.title}</strong>
        <small>
          {i.repo} #{i.number} · Updated {ago(i.updated)}
        </small>
      </span>
    </button>
  )
}
export function ReviewEntry({ p, i, c }: Row & { c: Conversation }) {
  const m = p.prefs.meta?.[i.id] ?? {},
    state = stateOf(c, m, p.login),
    done = state === 'Addressed'
  return (
    <div className="reviewEntry">
      <div className="row wrap">
        <strong>{c.actor}</strong>
        {c.decision && <span className="tag">{label(c.decision)}</span>}
        {bot(c) && <small>Bot</small>}
        <span className={state === 'Unresolved' ? 'amber' : 'muted'}>{state}</span>
        <small>{date(c.at)}</small>
        <span className="spacer" />
        <Source url={c.url} />
      </div>
      {c.path && (
        <code>
          {c.path}
          {c.line ? ':' + c.line : ''} · {c.count ?? 1} comment{(c.count ?? 1) > 1 ? 's' : ''}
        </code>
      )}
      {c.commit && i.sha && c.commit !== i.sha && (
        <small>Review on an earlier commit · {c.commit.slice(0, 8)}</small>
      )}
      <div className="cd-detail">
        <Markdown
          body={(c.decision ? c.text.replace(/^[A-Z_]+ - /, '') : c.text) || 'No text in this review.'}
          repo={i.repo}
        />
      </div>
      {c.reply && (
        <div className="lastReply">
          <div className="row wrap">
            <small>Latest reply · {c.reply.actor}</small>
            <Source url={c.reply.url} />
          </div>
          <div className="cd-detail">
            <Markdown body={c.reply.text} repo={i.repo} />
          </div>
        </div>
      )}
      {!c.resolved && !c.outdated && state !== 'Decision' && (
        <button
          className="btn"
          onClick={() =>
            change({ p, i }, { addressed: { ...m.addressed, [c.id]: done ? undefined : c.revision || c.at } })
          }
        >
          <Check />
          {done ? 'Undo addressed' : 'Mark addressed privately'}
        </button>
      )}
    </div>
  )
}
export function FollowActions({ p, i }: Row) {
  const m = p.prefs.meta?.[i.id] ?? {},
    f = followUp(i, p.prefs, Date.now(), p.login),
    [copy, setCopy] = useState('')
  const draft =
    i.type === 'issue'
      ? 'Hi! Is there any additional context I can provide to help move this issue forward? Thanks!'
      : "Hi! I'm following up on #" +
        i.number +
        ". When you have time, could you let me know if there's anything else you'd like me to change? Thanks for taking a look."
  return (
    <div className="followActions">
      <div className="row wrap">
        {active(i) && (
          <button
            className="btn"
            onClick={() =>
              change({ p, i }, { due: new Date(Date.now() + 3 * days).toISOString(), dismissedAt: undefined })
            }
          >
            <Clock3 />
            {m.due ? 'Move reminder 3 days out' : 'Remind in 3 days'}
          </button>
        )}
        {m.due && (
          <button className="btn" onClick={() => change({ p, i }, { due: undefined })}>
            Clear reminder
          </button>
        )}
        {active(i) && !m.due && (
          <button
            className="btn"
            onClick={() =>
              change({ p, i }, { dismissedAt: m.dismissedAt === f.activity ? undefined : f.activity })
            }
          >
            {m.dismissedAt === f.activity ? 'Restore suggestions' : 'Dismiss until update'}
          </button>
        )}
        <Source url={i.url} />
      </div>
      {(active(i) || m.followLog?.length) && (
        <details>
          <summary>Draft & follow-up history</summary>
          {active(i) && (
            <>
              <p>
                Check the latest discussion first. Nothing is posted automatically. Find logged messages under
                History.
              </p>
              <textarea
                aria-label="Follow-up draft"
                defaultValue={draft}
                rows={3}
                onChange={() => setCopy('')}
              />
              <div className="row wrap">
                <button
                  className="btn"
                  onClick={async (e) => {
                    const field = e.currentTarget.closest('details')!.querySelector('textarea')!
                    try {
                      await navigator.clipboard.writeText(field.value)
                      setCopy('Copied')
                    } catch {
                      field.focus()
                      field.select()
                      setCopy(
                        /Mac|iPhone|iPad/.test(navigator.platform)
                          ? 'Draft selected. Press Command+C to copy'
                          : 'Draft selected. Press Ctrl+C to copy',
                      )
                    }
                  }}
                >
                  <Copy />
                  Copy draft
                </button>
                <span role="status" aria-live="polite">
                  {copy}
                </span>
                <button
                  className="btn"
                  disabled={!!m.followLog?.[0] && Date.now() - Date.parse(m.followLog[0]) < days}
                  onClick={() => {
                    change(
                      { p, i },
                      {
                        beforeLog: { due: m.due, dismissedAt: m.dismissedAt },
                        followLog: [new Date().toISOString(), ...(m.followLog ?? [])].slice(0, 20),
                        due: undefined,
                        dismissedAt: undefined,
                      },
                    )
                  }}
                >
                  Log a follow-up I sent
                </button>
              </div>
            </>
          )}
          {m.followLog?.map((at, n) => (
            <div className="row" key={at}>
              <small>Logged {date(at)}</small>
              {n === 0 && m.beforeLog && (
                <button
                  onClick={() => {
                    change(
                      { p, i },
                      {
                        due: m.due ?? m.beforeLog?.due,
                        dismissedAt: m.dismissedAt ?? m.beforeLog?.dismissedAt,
                        beforeLog: undefined,
                        followLog: m.followLog?.slice(1),
                      },
                    )
                  }}
                >
                  Undo
                </button>
              )}
            </div>
          ))}
        </details>
      )}
    </div>
  )
}

export default function Health(p: Props) {
  const { page, items, prefs } = p,
    tracking = page === 'reviews',
    planning = page === 'follow-ups'
  const [query, setQuery] = useState(new URLSearchParams(p.search).get('q') ?? ''),
    [repo, setRepo] = useState(''),
    [filter, setFilter] = useState(planning && !query ? 'Queue' : 'All'),
    [source, setSource] = useState('All authors'),
    [limit, setLimit] = useState(40)
  const meta = (i: Item) => prefs.meta?.[i.id] ?? {}
  const open = items.filter((i) => active(i) && i.type === 'pr')
  const all = open
    .map((i) => ({ i, h: health(i, meta(i)) }))
    .sort(
      (a, b) =>
        Number(b.h.group === 'Attention') - Number(a.h.group === 'Attention') || b.h.score - a.h.score,
    )
  const reviews = open
    .flatMap((i) => feedback(i, p.login).map((c) => ({ i, c, state: stateOf(c, meta(i), p.login) })))
    .sort((a, b) => b.c.at.localeCompare(a.c.at))
  const plans = items
    .filter((i) => active(i) || meta(i).due || meta(i).followLog?.length)
    .map((i) => ({ i, f: followUp(i, prefs, Date.now(), p.login) }))
    .sort((a, b) => a.f.at - b.f.at)
  const counts = [
    all.filter((x) => x.h.group === 'Attention').length,
    reviews.filter((x) => x.state === 'Unresolved').length,
    plans.filter((x) => ['Due', 'Response'].includes(x.f.group)).length,
  ]
  const match = (i: Item, extra = '') =>
    (!repo || i.repo === repo) &&
    (/^\S+ #\d+$/.test(query.trim())
      ? (i.repo + ' #' + i.number).toLowerCase() === query.trim().toLowerCase()
      : [i.title, i.repo, '#' + i.number, extra].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const options = planning
    ? ['Queue', 'All', 'Due', 'Scheduled', 'Response', 'Later', 'Muted', 'Inactive', 'History']
    : tracking
      ? [
          'All',
          'Unresolved',
          'Discussion',
          'Review',
          'Replied',
          'Addressed',
          'Resolved',
          'Outdated',
          'Decision',
        ]
      : ['All', 'Attention', 'Waiting', 'Approved', 'Draft', 'Incomplete', 'Other']
  const prRows = all.filter(
    ({ i, h }) => match(i, h.signals.join(' ')) && (filter === 'All' || filter === h.group),
  )
  const reviewRows = reviews.filter(
    ({ i, c, state }) =>
      match(i, [c.actor, c.reply?.actor, c.path, c.text, c.reply?.text].join(' ')) &&
      (filter === 'All' || state === filter) &&
      (source === 'All authors' || bot(c) === (source === 'Bots')),
  )
  const planRows = plans.filter(
    ({ i, f }) =>
      match(i) &&
      (filter === 'History'
        ? meta(i).followLog?.length
        : filter === 'Queue'
          ? ['Due', 'Scheduled', 'Response'].includes(f.group)
          : filter === 'All' || filter === f.group),
  )
  const total = planning ? planRows.length : tracking ? reviewRows.length : prRows.length
  return (
    <div className="healthCenter">
      <div className="views">
        {centers.map(([id, name, Icon], n) => (
          <button key={id} aria-pressed={id === page} onClick={() => p.go(id)}>
            <Icon />
            {name}
            <span className="count">{counts[n]}</span>
          </button>
        ))}
      </div>
      <p className="muted">
        {planning
          ? 'Check quiet PRs and issues after 7 days by default. Select a repository to adjust its interval. Private reminders take priority.'
          : tracking
            ? 'Recent feedback on open PRs. Addressed is private. A new reply brings a thread back. Only GitHub can confirm resolution.'
            : 'Open PRs and drafts, prioritized by attention needed. Select a title to inspect reviews, checks and next steps.'}
      </p>
      <div className="row wrap toolbar">
        <input
          aria-label="Search work"
          placeholder={tracking ? 'Search reviewer, file or comment…' : 'Search PR, issue or repository…'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select aria-label="Filter repository" value={repo} onChange={(e) => setRepo(e.target.value)}>
          <option value="">All repositories</option>
          {[...new Set(items.map((i) => i.repo))].sort().map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <select aria-label="Filter status" value={filter} onChange={(e) => setFilter(e.target.value)}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        {tracking && (
          <select aria-label="Author type" value={source} onChange={(e) => setSource(e.target.value)}>
            {['All authors', 'People', 'Bots'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        {planning && repo && (
          <label>
            Wait{' '}
            <select
              aria-label="Follow-up interval"
              value={prefs.intervals?.[repo] ?? 7}
              onChange={(e) => p.save({ intervals: { ...prefs.intervals, [repo]: Number(e.target.value) } })}
            >
              {[3, 7, 10, 14, 21, 30].map((n) => (
                <option key={n} value={n}>
                  {n} days
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <small aria-live="polite">
        {total} results ·{' '}
        {tracking
          ? 'Up to 30 threads and 12 recent events per PR. Previews may be shortened.'
          : planning
            ? 'All reminders and logs are private.'
            : 'Unknown signals need verification on GitHub.'}
      </small>
      {tracking && open.some((i) => i.partialThreads || !i.conversations) && (
        <small className="amber">
          Some inline threads are unavailable. Refresh with GitHub connected for more coverage.
        </small>
      )}
      {!total && (
        <div className="empty">
          {planning
            ? 'No matching follow-ups. Choose Later to see upcoming suggestions or open an item to set a reminder.'
            : 'No matches in imported data. Check your filters or refresh GitHub.'}
        </div>
      )}
      <div>
        {planning
          ? planRows.slice(0, limit).map(({ i, f }) => (
              <section className="healthRow" key={i.id}>
                <Identity i={i} p={p} />
                <div className="row wrap">
                  <strong className={f.group === 'Due' ? 'amber' : 'accent'}>{f.group}</strong>
                  {f.reason}
                  {f.group === 'Response' && f.reply && <Source url={f.reply.reply?.url ?? f.reply.url} />}
                  {!['Muted', 'Inactive'].includes(f.group) && <small>{date(f.at)}</small>}
                </div>
                {meta(i).followLog?.length ? (
                  <small>Last follow-up · {date(meta(i).followLog![0])}</small>
                ) : null}
                <FollowActions i={i} p={p} />
              </section>
            ))
          : tracking
            ? reviewRows.slice(0, limit).map(({ i, c }) => (
                <section className="healthRow" key={i.id + c.id}>
                  <Identity i={i} p={p} />
                  <ReviewEntry p={p} i={i} c={c} />
                </section>
              ))
            : prRows.slice(0, limit).map(({ i, h }) => (
                <section className="healthRow" key={i.id}>
                  <div className="row wrap">
                    <Identity i={i} p={p} />
                    <strong className={h.group === 'Attention' ? 'amber' : 'muted'}>{h.group}</strong>
                  </div>
                  <div className="signals">
                    {[
                      ['Review', label(i.review)],
                      ['Checks', label(i.ci)],
                      ['Merge', label(i.merge)],
                      ['Open threads', i.threads ?? 'Unknown'],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <small>{k}</small>
                        {v}
                      </div>
                    ))}
                  </div>
                  <div className="row wrap">
                    {h.signals.map((s) => (
                      <span className="tag amber" key={s}>
                        {s}
                      </span>
                    ))}
                    {h.next}
                  </div>
                  <div className="row wrap">
                    <button className="accent" onClick={() => p.open(i)}>
                      Inspect PR <ArrowUpRight />
                    </button>
                    <button onClick={() => p.go('reviews?q=' + encodeURIComponent(i.repo + ' #' + i.number))}>
                      Feedback
                    </button>
                    <button
                      onClick={() => p.go('follow-ups?q=' + encodeURIComponent(i.repo + ' #' + i.number))}
                    >
                      Follow up
                    </button>
                    <Source url={i.url} />
                  </div>
                </section>
              ))}
      </div>
      {total > limit && (
        <button className="btn" onClick={() => setLimit(limit + 40)}>
          Load more
        </button>
      )}
    </div>
  )
}
