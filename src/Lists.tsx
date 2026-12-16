import Detail from './Detail'
import { useState } from 'react'
import { BookmarkPlus, List, Columns3, Table2, Plus, SlidersHorizontal } from 'lucide-react'
import { active, age, assess, bands, archived, asleep } from './engine'
import { Modal, Line, title } from './ui'
import type { Props, Item } from './types'

function Idea({ p, close }: { p: Props; close: () => void }) {
  return (
    <Modal close={close}>
      <h2>Private issue idea</h2>
      <p>Prepare a report here. Nothing is posted to GitHub.</p>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget),
            now = new Date().toISOString()
          const idea: Item = {
            id: crypto.randomUUID(),
            repo: String(data.get('repo')),
            title: String(data.get('title')),
            number: 0,
            url: '',
            type: 'issue',
            state: 'DRAFT',
            body: String(data.get('body')),
            updated: now,
            created: now,
          }
          p.save({ ideas: [idea, ...(p.prefs.ideas ?? [])] })
          close()
          p.open(idea)
        }}
      >
        <input
          name="repo"
          placeholder="owner/repository"
          required
          pattern="[a-zA-Z0-9_.\-]+/[a-zA-Z0-9_.\-]+"
        />
        <input name="title" placeholder="Proposed issue title" required />
        <textarea
          rows={13}
          name="body"
          defaultValue={
            [
              'Problem',
              'Evidence',
              'Steps to reproduce',
              'Possible solution',
              'Related issues and duplicates',
              'Guidelines',
              'Complexity and confidence',
              'Next action',
              'Status',
            ].join(':\n\n') + ':'
          }
        />
        <button className="btn primary">Save privately</button>
      </form>
    </Modal>
  )
}
const columns = [
  'Repository',
  'Review',
  'CI',
  'Threads',
  'Merge',
  'Priority',
  'Created',
  'Updated',
  'Next action',
]
export default function Lists(p: Props) {
  const { prefs, page, items, save } = p,
    meta = prefs.meta ?? {},
    pr = page === 'pull-requests',
    issue = page === 'issues',
    alerts = page === 'notifications',
    inbox = !pr && !issue
  const [dialog, set] = useState(''),
    [more, expand] = useState(false),
    [chosen, choose] = useState(''),
    [limit, show] = useState(60)
  const params = new URLSearchParams(p.search ?? location.search),
    get = (s: string) => params.get(s) || ''
  function change(k: string, v: string) {
    if (v) params.set(k, v)
    else params.delete(k)
    p.go(page + '?' + params)
  }
  const filter = get('filter') || (inbox ? (alerts ? 'Unread' : 'Needs action') : pr ? 'Open' : 'All'),
    layout = get('layout') || (page === 'inbox' ? 'List' : prefs.layout) || 'List'
  const filters = pr
    ? [
        'All',
        'Open',
        'Merged',
        'Closed',
        'Draft',
        'Changes requested',
        'Awaiting review',
        'Approved',
        'CI failing',
        'Merge conflict',
        'Needs action',
        'Inactive',
        'Pinned',
      ]
    : issue
      ? [
          'All',
          'Open',
          'Closed',
          'Created by me',
          'Assigned',
          'Pinned',
          'In progress',
          'Private ideas',
          'Saved',
        ]
      : [
          'Needs action',
          'Waiting',
          'Unread',
          'Awaiting review',
          'Checks pending',
          'Changes requested',
          'CI failing',
          'Follow-ups',
          'Resolved',
          'Snoozed',
          'Archived',
          'Pinned',
          'All',
        ]
  const all = issue
    ? [
        ...items.filter((i) => i.type === 'issue'),
        ...(prefs.ideas ?? []),
        ...(prefs.saved ?? []).filter((i) => !items.some((t) => t.id === i.id)),
      ]
    : pr
      ? items.filter((i) => i.type === 'pr')
      : [
          ...items,
          ...(prefs.ideas ?? []),
          ...(prefs.saved ?? []).filter((i) => !items.some((t) => t.id === i.id)),
        ]
  const options = (k: string, label: string, values: string[], value = get(k)) => (
    <select key={k} aria-label={label} value={value} onChange={(e) => change(k, e.target.value)}>
      {!['sort', 'filter'].includes(k) && <option value="">{label}</option>}
      {values.map((v) => (
        <option key={v} value={v}>
          {v}
        </option>
      ))}
    </select>
  )
  const status = (i: Item) => assess(i, meta[i.id])
  const rows = all.filter((i) => {
    const m = meta[i.id] ?? {},
      f = status(i),
      hidden = archived(i, m) || asleep(m)
    const match: Record<string, boolean> = {
      All: true,
      Waiting: !hidden && ['MAINTAINER', 'AUTOMATION'].includes(f.owner),
      Open: active(i),
      Assigned: !!i.assigned,
      'Created by me': i.author === p.login,
      'Private ideas': !i.number,
      Saved: !!prefs.saved?.some((t) => t.id === i.id),
      'In progress': m.stage === 'In progress',
      Approved: i.review === 'APPROVED' && active(i),
      'Needs action': f.owner === 'USER' && !hidden,
      Unread: !hidden && m.read !== i.updated,
      Pinned: !!m.pin,
      Inactive: active(i) && age(i.updated) > 14,
      'Follow-ups': !!m.due,
      Resolved: f.owner === 'NONE',
      Archived: archived(i, m),
      Snoozed: asleep(m),
    }
    return (
      (match[filter] ?? (title(i.state) === filter || f.reason === filter || f.signals.includes(filter))) &&
      (!get('repo') || get('repo') === i.repo) &&
      (!get('owner') || get('owner') === f.owner) &&
      (!get('priority') || get('priority') === f.priority) &&
      (!get('ci') || get('ci') === i.ci) &&
      (!get('review') || get('review') === i.review) &&
      (!get('merge') || get('merge') === i.merge) &&
      (!get('from') || i.updated >= get('from')) &&
      (!get('to') || i.updated.slice(0, 10) <= get('to')) &&
      [i.title, i.repo, '#' + i.number, i.language, i.author, ...(i.labels ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(get('q').toLowerCase())
    )
  })
  const sort = get('sort') || (inbox ? 'Priority' : 'Latest activity')
  rows.sort(
    (a, b) =>
      Number(!!meta[b.id]?.pin) - Number(!!meta[a.id]?.pin) ||
      (sort === 'Priority'
        ? status(b).score - status(a).score
        : sort === 'Repository'
          ? a.repo.localeCompare(b.repo)
          : sort === 'Oldest'
            ? a.created.localeCompare(b.created)
            : sort === 'Newest'
              ? b.created.localeCompare(a.created)
              : sort === 'Recently merged'
                ? (b.mergedAt ?? '').localeCompare(a.mergedAt ?? '')
                : sort === 'Longest waiting'
                  ? a.updated.localeCompare(b.updated)
                  : 0) ||
      b.updated.localeCompare(a.updated),
  )
  const visible = rows.slice(0, limit),
    line = (i: Item) => <Line key={i.id} i={i} p={p} action={inbox} />,
    cols = prefs.columns ?? ['Repository', 'Status', 'Updated']
  const views = pr
    ? ['Open', 'Needs action', 'Awaiting review', 'Merged', 'Closed', 'All']
    : issue
      ? ['All', 'Assigned', 'Created by me', 'Saved', 'Closed']
      : alerts
        ? ['Unread', 'All', 'Archived']
        : ['Needs action', 'Waiting', 'All', 'Snoozed', 'Archived']
  const selected = visible.find((i) => i.id === chosen) ?? visible[0]
  const chips = [...params].filter(
    ([k]) => !['q', 'layout', 'item', 'sort'].includes(k) && (k !== 'filter' || !views.includes(filter)),
  )
  const group = (i: Item) =>
    get('group') === 'Repository'
      ? i.repo
      : get('group') === 'Responsibility'
        ? title(status(i).owner)
        : get('group') === 'Activity'
          ? i.updated.slice(0, 10)
          : title(i.state)
  const cell = (i: Item, c: string) =>
    [
      i.repo,
      i.review,
      i.ci,
      i.threads,
      i.merge,
      status(i).priority,
      i.created.slice(0, 10),
      i.updated.slice(0, 10),
      status(i).next,
      status(i).reason === 'No confirmed action' ? title(i.state) : status(i).reason,
    ][columns.indexOf(c)] ?? 'Unknown'
  return (
    <>
      <div className="views">
        {views.map((v) => (
          <button key={v} aria-pressed={filter === v} onClick={() => change('filter', v)}>
            {inbox && v === 'All' ? 'All updates' : v}
          </button>
        ))}
      </div>
      <div className="row wrap toolbar">
        <input
          aria-label="Search contributions"
          placeholder="Search title, repository or label…"
          value={get('q')}
          onChange={(e) => change('q', e.target.value)}
        />
        {!inbox && options('repo', 'All repositories', [...new Set(all.map((i) => i.repo))].sort())}
        <button className="btn" aria-expanded={more} onClick={() => expand(!more)}>
          <SlidersHorizontal />
          Filters
        </button>
        {options(
          'sort',
          'Sort',
          [
            'Latest activity',
            'Priority',
            'Oldest',
            'Newest',
            'Recently merged',
            'Longest waiting',
            'Repository',
          ],
          sort,
        )}
        <button aria-label="Save view" title="Save view" className="btn" onClick={() => set('save')}>
          <BookmarkPlus />
        </button>
        {issue && (
          <button className="btn primary" onClick={() => set('idea')}>
            <Plus />
            Idea
          </button>
        )}
      </div>
      {!!chips.length && (
        <div className="row wrap">
          {chips.map(([k, v]) => (
            <button className="chip" key={k} onClick={() => change(k, '')}>
              {k} · {v} ×
            </button>
          ))}
        </div>
      )}
      {more && (
        <div className="row wrap">
          {options('filter', 'Status', filters, filter)}
          {inbox && options('repo', 'All repositories', [...new Set(all.map((i) => i.repo))].sort())}
          {layout === 'List' &&
            options('group', 'Group by', ['Repository', 'Responsibility', 'Status', 'Activity'])}
          {options('owner', 'Responsibility', [
            'USER',
            'MAINTAINER',
            'AUTOMATION',
            'OPTIONAL',
            'UNKNOWN',
            'NONE',
          ])}
          {options('priority', 'Priority', bands)}
          {(['review', 'ci', 'merge'] as const).map((k) =>
            options(k, k.toUpperCase(), [...new Set(all.map((i) => i[k] || '').filter(Boolean))]),
          )}
          {['from', 'to'].map((k) => (
            <label key={k}>
              Updated {k} <input type="date" value={get(k)} onChange={(e) => change(k, e.target.value)} />
            </label>
          ))}
          <button className="btn" onClick={() => p.go(page)}>
            Reset filters
          </button>
        </div>
      )}
      <div className="row">
        <small>
          {rows.length} {rows.length === 1 ? 'result' : 'results'}
        </small>
        <span className="spacer" />
        {layout === 'Table' && <button onClick={() => set('cols')}>Columns</button>}
        {(
          [
            ['List', List],
            ['Table', Table2],
            ['Board', Columns3],
          ] as const
        ).map(([s, I]) => (
          <button
            key={s}
            className={'icon ' + (layout === s ? 'selected' : '')}
            aria-label={s}
            title={s}
            aria-pressed={layout === s}
            onClick={() => {
              if (page !== 'inbox') save({ layout: s })
              change('layout', s)
            }}
          >
            <I />
          </button>
        ))}
      </div>
      {!rows.length ? (
        <div className="panel empty">
          {filter === 'Needs action' && !chips.length && !get('q')
            ? 'You’re caught up. No actions are due.'
            : 'No matches. Try a different view or clear your filters.'}
          <button className="btn" onClick={() => p.go(page + '?filter=All')}>
            View all
          </button>
        </div>
      ) : layout === 'Board' ? (
        <div className="board">
          {[...new Set(visible.map((i) => (inbox ? status(i).owner : meta[i.id]?.stage || i.state)))].map(
            (k) => (
              <div className="panel" key={k}>
                <h3>{title(k)}</h3>
                {visible
                  .filter((i) => (inbox ? status(i).owner : meta[i.id]?.stage || i.state) === k)
                  .map(line)}
              </div>
            ),
          )}
        </div>
      ) : layout === 'Table' ? (
        <div className="panel scroll">
          <table>
            <thead>
              <tr>
                <th>Contribution</th>
                {cols.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((i) => (
                <tr key={i.id}>
                  <td>
                    <button data-item={i.id} onClick={() => p.open(i)}>
                      #{i.number} {i.title}
                    </button>
                  </td>
                  {cols.map((c) => (
                    <td key={c}>{cell(i, c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={page === 'inbox' ? 'triage' : ''}>
          <div className="records">
            {Object.entries(
              visible.reduce<Record<string, Item[]>>((acc, i) => {
                const key = get('group') ? group(i) : ''
                ;(acc[key] ??= []).push(i)
                return acc
              }, Object.create(null)),
            ).map(([name, list]) => (
              <div key={name}>
                {name && (
                  <h3>
                    {name} · {list.length}
                  </h3>
                )}
                {list.map((i) =>
                  page !== 'inbox' ? (
                    line(i)
                  ) : (
                    <div
                      key={i.id}
                      className={selected === i ? 'current' : ''}
                      onFocus={() => choose(i.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          p.open(i)
                        }
                      }}
                    >
                      <Line
                        i={i}
                        action
                        p={{
                          ...p,
                          open: () => (matchMedia('(min-width:1100px)').matches ? choose(i.id) : p.open(i)),
                        }}
                      />
                    </div>
                  ),
                )}
              </div>
            ))}
          </div>
          {page === 'inbox' && selected && (
            <section className="inspection" key={selected.id}>
              <button className="expandDetail" onClick={() => p.open(selected)}>
                Expand ↗
              </button>
              <Detail {...p} item={selected} close={() => choose('')} />
            </section>
          )}
        </div>
      )}
      {rows.length > limit && (
        <button className="btn" onClick={() => show(limit + 60)}>
          Load more
        </button>
      )}
      {dialog === 'idea' && <Idea p={p} close={() => set('')} />}
      {dialog === 'cols' && (
        <Modal close={() => set('')}>
          <h2>Visible columns</h2>
          {[...cols, ...columns.filter((c) => !cols.includes(c))].map((c) => (
            <div className="row" key={c}>
              <label>
                <input
                  type="checkbox"
                  checked={cols.includes(c)}
                  onChange={() =>
                    save({ columns: cols.includes(c) ? cols.filter((v) => v !== c) : [...cols, c] })
                  }
                />{' '}
                {c}
              </label>
              {cols.includes(c) && (
                <button onClick={() => save({ columns: [c, ...cols.filter((v) => v !== c)] })}>
                  Move first
                </button>
              )}
            </div>
          ))}
        </Modal>
      )}
      {dialog === 'save' && (
        <Modal close={() => set('')}>
          <h2>Save view</h2>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              params.set('layout', layout)
              save({
                views: [
                  ...(prefs.views ?? []),
                  { name: String(new FormData(e.currentTarget).get('name')), url: page + '?' + params },
                ],
              })
              set('')
            }}
          >
            <input name="name" required placeholder="View name" />
            <button className="btn primary">Save view</button>
          </form>
        </Modal>
      )}
    </>
  )
}
