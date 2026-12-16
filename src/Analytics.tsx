import { useState } from 'react'
import { Download, GitPullRequest, CircleDot, GitMerge, Activity, ArrowUpRight } from 'lucide-react'
import { active, age, assess, days, outcomes, ago } from './engine'
import { Line } from './ui'
import type { Item, Props } from './types'
import './analytics.css'

const day = (t: number) => new Date(t).toISOString().slice(0, 10)
const dateLabel = (t: number) =>
  new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const span = (d: number | null) =>
  d === null ? 'Unavailable' : d < 1 ? (d * 24).toFixed(1) + 'h' : d.toFixed(1) + 'd'
const compare = (a: Item, b: Item) => b.updated.localeCompare(a.updated)
const reviews = (i: Item) =>
  (i.events ?? []).filter(
    (e) => i.type === 'pr' && /#pullrequestreview-\d+$/.test(e.url) && e.actor !== i.author,
  )
const blocked = (i: Item) => i.type === 'pr' && active(i) && assess(i).owner === 'USER'
const unique = (values: string[]) => Array.from(new Set(values)).sort()
const labels = ['PRs created', 'PRs merged', 'Issues opened', 'Review events', 'Repositories']
function exportData(rows: Item[], kind: string, caption: string) {
  const records = rows.map(
    ({ repo, number, type, state, ci, review, merge, created, mergedAt, updated, url }) => ({
      cohort: caption,
      repo,
      number,
      type,
      state,
      ci,
      review,
      merge,
      created,
      mergedAt,
      updated,
      url,
    }),
  )
  const { rate, terminal, merged, median, n } = outcomes(rows)
  const csv = (v: unknown) =>
    '"' +
    String(v ?? '')
      .replace(/^[=+@\-\s]/, "'$&")
      .replaceAll('"', '""') +
    '"'
  const content =
    kind === 'json'
      ? JSON.stringify(records, null, 2)
      : kind === 'csv'
        ? [Object.keys(records[0]), ...records.map((x) => Object.values(x))]
            .map((row) => row.map(csv).join(','))
            .join('\r\n')
        : [
            '# contriDeck · ' + caption,
            rows.length + ' tracked items created in this period.',
            'Merged among completed PRs: ' +
              (rate === null ? 'Unavailable' : rate + '% (' + merged + '/' + terminal + ')'),
            'Median time to merge: ' + span(median) + ' (n=' + n + ')',
            'Open PRs including drafts: ' + rows.filter((i) => active(i) && i.type === 'pr').length,
            'Currently blocked PRs: ' + rows.filter(blocked).length,
            'Tracked issues: ' + rows.filter((i) => i.type === 'issue').length,
          ].join('\n\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([content], {
      type: kind === 'csv' ? 'text/csv' : kind === 'json' ? 'application/json' : 'text/markdown',
    }),
  )
  link.download = 'contriDeck-' + (caption.startsWith('Demo') ? 'demo-' : '') + 'analytics.' + kind
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

function Trend({ rows, start, end }: { rows: Item[]; start: number; end: number }) {
  const [metric, setMetric] = useState(0)
  const [focus, setFocus] = useState<number>()
  const count = Math.round((end - start) / days)
  const width = count <= 31 ? 1 : count <= 182 ? 7 : Math.ceil(count / 24)
  const buckets = Array.from({ length: Math.ceil(count / width) }, (_, i) => ({
    time: start + i * width * days,
    values: [0, 0, 0, 0, 0],
    repos: new Set<string>(),
  }))
  const add = (at: string, k: number, repo: string) => {
    const b = buckets[Math.floor((Date.parse(at) - start) / (width * days))]
    if (!b || Date.parse(at) >= end) return
    b.values[k]++
    b.repos.add(repo)
    b.values[4] = b.repos.size
  }
  rows.forEach((i) => {
    add(i.created, i.type === 'pr' ? 0 : 2, i.repo)
    if (i.mergedAt) add(i.mergedAt, 1, i.repo)
    reviews(i).forEach((e) => add(e.at, 3, i.repo))
  })
  const peak = Math.max(1, ...buckets.map((b) => b.values[metric]))
  const describe = (n: number) => {
    const b = buckets[n]
    return (
      dateLabel(b.time) +
      (width > 1 ? ' – ' + dateLabel(Math.min(end, b.time + width * days) - days) : '') +
      ' · ' +
      b.values[metric] +
      ' ' +
      labels[metric].toLowerCase()
    )
  }
  return (
    <section className="panel anChart">
      <div className="row">
        <h3>
          <Activity size={16} /> Activity by {width === 1 ? 'day' : width === 7 ? 'week' : width + ' days'}
        </h3>
        <select
          aria-label="Activity metric"
          value={metric}
          onChange={(e) => setMetric(Number(e.target.value))}
        >
          {labels.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <small aria-live="polite">
        {focus !== undefined && buckets[focus]
          ? describe(focus)
          : 'Peak · ' +
            Math.max(...buckets.map((b) => b.values[metric])) +
            ' ' +
            labels[metric].toLowerCase()}
      </small>
      <div className="anBars">
        <svg viewBox="0 0 1000 150" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            stroke="currentColor"
            fill="none"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            points={buckets
              .map((b, i) =>
                [((i + 0.5) * 1000) / buckets.length, 145 - (b.values[metric] / peak) * 120].join(','),
              )
              .join(' ')}
          />
        </svg>
        {buckets.map((b, i) => (
          <button
            key={i}
            title={describe(i)}
            aria-label={describe(i)}
            onMouseEnter={() => setFocus(i)}
            onFocus={() => setFocus(i)}
            onClick={() => setFocus(i)}
          >
            <span style={{ bottom: 5 + (b.values[metric] / peak) * 120 + 'px' }} />
          </button>
        ))}
      </div>
      <div className="row">
        <small>{day(start)}</small>
        <small>{day(end - days)}</small>
      </div>
      <p>
        Events during this period, including work opened earlier. Repository counts use openings, merges and
        imported review events.
      </p>
    </section>
  )
}

function Calendar({ rows, start, end }: { rows: Item[]; start: number; end: number }) {
  const first = Math.max(start, end - 91 * days)
  const [selection, setSelection] = useState<number>()
  const counts = new Map<number, number>()
  rows.forEach((i) => {
    const d = Math.floor(Date.parse(i.created) / days) * days
    counts.set(d, (counts.get(d) ?? 0) + 1)
  })
  const dates = Array.from({ length: (end - first) / days }, (_, j) => first + j * days)
  const peak = Math.max(1, ...dates.map((d) => counts.get(d) ?? 0))
  const detail = (d: number) => day(d) + ' · ' + (counts.get(d) ?? 0) + ' items opened'
  return (
    <section className="panel anChart">
      <div className="row">
        <h3>Opening calendar</h3>
        <small>
          {day(first)} – {day(end - days)} UTC
        </small>
      </div>
      <div className="anCalendar">
        {dates.map((d, j) => (
          <button
            key={d}
            title={detail(d)}
            aria-label={detail(d)}
            onClick={() => setSelection(d)}
            onFocus={() => setSelection(d)}
            onMouseEnter={() => setSelection(d)}
            style={{
              gridRow: ((new Date(d).getUTCDay() + 6) % 7) + 1,
              gridColumn: 1 + Math.floor((j + ((new Date(first).getUTCDay() + 6) % 7)) / 7),
              background: counts.has(d) ? 'var(--accent)' : 'var(--line)',
              opacity: counts.has(d) ? 0.4 + (0.6 * counts.get(d)!) / peak : 1,
            }}
          />
        ))}
      </div>
      <small aria-live="polite">
        {selection !== undefined && selection >= first && selection < end
          ? detail(selection)
          : 'One column per week, Monday first. Select a day for its count.'}
      </small>
    </section>
  )
}
function Insights({ p, rows }: { p: Props; rows: Item[] }) {
  const current = rows.filter(active).sort(compare)
  const groups: [string, string, Item[]][] = [
    [
      'Changes requested',
      'Read the latest review before updating your branch.',
      current.filter((i) => i.review === 'CHANGES_REQUESTED'),
    ],
    [
      'Checks failing',
      'Inspect the latest workflow to identify the failure.',
      current.filter((i) => i.ci === 'FAILING'),
    ],
    [
      'Merge conflicts',
      'Compare your branch with the base branch.',
      current.filter((i) => i.merge === 'CONFLICTING'),
    ],
    [
      'Unresolved conversations',
      'Check the latest replies before deciding who should respond.',
      current.filter((i) => i.threads),
    ],
    [
      'Awaiting review',
      'A review is still required and no contributor blocker takes precedence.',
      current.filter((i) => assess(i).owner === 'MAINTAINER'),
    ],
    [
      'No update in 14 days',
      'Check for context on GitHub before following up.',
      current.filter((i) => age(i.updated) >= 14),
    ],
  ]
  const available = groups.filter((g) => g[2].length)
  return (
    <>
      <p>
        Current signals from open work created in this period. One item can appear in multiple groups. Missing
        checks and reviews don’t imply success.
      </p>
      {!available.length && (
        <section className="panel">
          <p>No supported findings for these filters. Check sync coverage in Settings.</p>
        </section>
      )}
      {available.map(([title, tip, items]) => (
        <section key={title} className="panel">
          <div className="section">
            <h3>
              {title} <span className="count">{items.length}</span>
            </h3>
          </div>
          <p>{tip}</p>
          {items.map((i) => (
            <Line key={i.id} p={p} i={i} />
          ))}
        </section>
      ))}
    </>
  )
}

export default function Analytics(p: Props) {
  const [order, setOrder] = useState('Most active')
  const [range, setRange] = useState('30')
  const [repo, setRepo] = useState('')
  const [org, setOrg] = useState('')
  const today = Date.parse(day(Date.now()))
  const [from, setFrom] = useState(day(today - 29 * days))
  const [until, setUntil] = useState(day(today))
  const [format, setFormat] = useState('csv')
  const all = p.items.filter((i) =>
    p.demo ? i.id.startsWith('demo') : i.url.startsWith('https://github.com/'),
  )
  const region = all.filter((i) => !org || i.repo.split('/')[0] === org)
  const scope = region.filter((i) => !repo || i.repo === repo)
  const start =
    range === 'custom'
      ? Date.parse(from)
      : range === 'all'
        ? Date.parse(day(Math.min(today, ...scope.map((i) => Date.parse(i.created)).filter(Number.isFinite))))
        : today - (Number(range) - 1) * days
  const end = range === 'custom' ? Date.parse(until) + days : today + days
  const valid = start < end && end <= today + days
  const rows = scope.filter((i) => Date.parse(i.created) >= start && Date.parse(i.created) < end)
  const prs = rows.filter((i) => i.type === 'pr'),
    issues = rows.filter((i) => i.type === 'issue')
  const open = prs.filter(active)
  const threads = open.filter((i) => typeof i.threads === 'number')
  const { rate, terminal, merged, median, n } = outcomes(rows)
  const summary = [
    ['Merge rate', rate === null ? '—' : rate + '%', merged + ' of ' + terminal + ' completed PRs'],
    ['Median time to merge', span(median), n + ' timestamped merges'],
    [
      'Average open age',
      span(open.length ? open.reduce((s, i) => s + age(i.created), 0) / open.length : null),
      open.length + ' open PRs incl. drafts',
    ],
    ['Blocked PRs', rows.filter(blocked).length, 'Review, checks or conflicts'],
  ]
  const groups = unique(rows.map((i) => i.repo))
    .map((name) => ({ name, work: rows.filter((i) => i.repo === name).sort(compare) }))
    .sort((a, b) =>
      order === 'Name'
        ? a.name.localeCompare(b.name)
        : order === 'Most merged'
          ? outcomes(b.work).merged - outcomes(a.work).merged
          : b.work.length - a.work.length,
    )
  const largest = Math.max(1, ...groups.map((g) => g.work.length))
  const caption = valid
    ? (p.demo ? 'Demo' : 'Imported') +
      ' · ' +
      (repo || org || 'All repositories') +
      ' · ' +
      day(start) +
      ' to ' +
      day(end - days) +
      ' UTC'
    : ''
  return (
    <div className="anPage">
      <div className="anTools row">
        <select aria-label="Date range" value={range} onChange={(e) => setRange(e.target.value)}>
          {[7, 30, 90, 365].map((d) => (
            <option key={d} value={d}>
              Last {d} days
            </option>
          ))}
          <option value="all">All imported history</option>
          <option value="custom">Custom range</option>
        </select>
        {range === 'custom' && (
          <>
            <input
              type="date"
              aria-label="From"
              max={day(today)}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <input
              type="date"
              aria-label="Through"
              max={day(today)}
              value={until}
              onChange={(e) => setUntil(e.target.value)}
            />
          </>
        )}
        <select
          aria-label="Repository owner"
          value={org}
          onChange={(e) => {
            setOrg(e.target.value)
            setRepo('')
          }}
        >
          <option value="">All owners</option>
          {unique(all.map((i) => i.repo.split('/')[0])).map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select aria-label="Repository" value={repo} onChange={(e) => setRepo(e.target.value)}>
          <option value="">All repositories</option>
          {unique(region.map((i) => i.repo)).map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        {p.page === 'analytics' && (
          <div className="row">
            <select aria-label="Export format" value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
              <option value="md">Markdown</option>
            </select>
            <button
              className="btn"
              disabled={!valid || !rows.length}
              onClick={() => exportData(rows, format, caption)}
            >
              <Download size={15} /> Export
            </button>
          </div>
        )}
      </div>
      {!valid ? (
        <p>Enter a valid date range ending today or earlier.</p>
      ) : (
        <>
          <small>
            {caption} · {rows.length} items created
          </small>
          {p.page === 'insights' ? (
            <Insights p={p} rows={rows} />
          ) : (
            <>
              {rows.length ? (
                <div className="anSummary panel">
                  {summary.map(([name, value, detail]) => (
                    <div key={name}>
                      <small>{name}</small>
                      <strong>{value}</strong>
                      <small>{detail}</small>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No items opened during this period. Try a wider range.</p>
              )}
              {scope.length > 0 && <Trend rows={scope} start={start} end={end} />}
              {!!rows.length && (
                <>
                  <section className="panel">
                    <div className="section">
                      <h3>Repository comparison</h3>
                      <select
                        aria-label="Compare repositories"
                        value={order}
                        onChange={(e) => setOrder(e.target.value)}
                      >
                        {['Most active', 'Most merged', 'Name'].map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </div>
                    {groups.map(({ name, work }) => (
                      <button
                        key={name}
                        className="anRepo"
                        onClick={() => p.go('repositories?repo=' + encodeURIComponent(name))}
                      >
                        <span>
                          <strong>{name}</strong>
                          <small>Updated {ago(work[0].updated)} ago</small>
                        </span>
                        <span>
                          <span className="anTrack">
                            <span style={{ width: (work.length / largest) * 100 + '%' }} />
                          </span>
                          <small>{work.length} tracked</small>
                        </span>
                        <span>
                          <GitMerge size={14} />
                          {outcomes(work).merged} merged
                        </span>
                        <span>
                          <GitPullRequest size={14} />
                          {work.filter(blocked).length} blocked
                        </span>
                        <span>
                          <CircleDot size={14} />
                          {work.filter((i) => i.type === 'issue' && active(i)).length} open issues
                        </span>
                        <ArrowUpRight size={14} />
                      </button>
                    ))}
                  </section>
                  <details>
                    <summary>Daily activity calendar</summary>
                    <Calendar rows={rows} start={start} end={end} />
                  </details>
                  <details className="anNotes">
                    <summary>Coverage & metric definitions</summary>
                    <p>
                      Current outcomes for items opened in the selected period. Of {prs.length} PRs, {merged}{' '}
                      merged and {terminal - merged} closed without merging. The merge rate excludes drafts,
                      open PRs and unknown outcomes.
                    </p>
                    <p>
                      {issues.length} issues tracked, including assignments.{' '}
                      {issues.filter((i) => i.author?.toLowerCase() === p.login.toLowerCase()).length}{' '}
                      authored by this account and {issues.filter((i) => i.state === 'CLOSED').length} closed
                      overall. Closure doesn’t confirm resolution.
                    </p>
                    <p>
                      {rows.filter((i) => assess(i).owner === 'USER').length} items need contributor attention
                      and {rows.filter((i) => assess(i).owner === 'MAINTAINER').length} await review.{' '}
                      {threads.length ? threads.reduce((s, i) => s + i.threads!, 0) : 'Unknown'} unresolved
                      threads across {threads.length} measured open PRs.
                    </p>
                    <p>
                      {prs.flatMap(reviews).length} imported review events. First human review and time to
                      address feedback are unavailable because review histories may be partial and reviewer
                      roles are unverified.
                    </p>
                  </details>
                </>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
