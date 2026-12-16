import { useState, useEffect } from 'react'
import type { Item, Props } from './types'
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  BookMarked,
  CircleDot,
  Plus,
  Search,
  Star,
  GitFork,
} from 'lucide-react'
import { active, ago, age, days, outcomes } from './engine'
import { Line, queue } from './ui'
import './repos.css'

const valid = (r: string) => /^[\w-]+\/[\w.-]+$/.test(r) && !r.endsWith('/.') && !r.endsWith('/..')
const lower = (s: string) => s.toLowerCase()
const unique = (names: string[]) => [...new Map(names.map((n) => [lower(n), n])).values()]
const newest = (a: Item, b: Item) => b.updated.localeCompare(a.updated)
const paramsFor = (p: Props) => (name: string) =>
  new URLSearchParams(p.search ?? location.search).get(name) ?? ''
const following = (p: Props, r: string) => p.prefs.follow?.some((x) => lower(x) === lower(r))
function Follow({ p, r }: { p: Props; r: string }) {
  const on = !!following(p, r),
    list = p.prefs.follow ?? []
  return (
    <button
      className="btn"
      aria-pressed={on}
      title="Follow in contriDeck"
      onClick={() => p.save({ follow: on ? list.filter((x) => lower(x) !== lower(r)) : [...list, r] })}
    >
      <Star fill={on ? 'currentColor' : 'none'} />
      {on ? 'Following' : 'Follow'}
    </button>
  )
}

export default function Repos(p: Props) {
  const param = paramsFor(p)
  const repo = param('repo')
  const names = unique([...(p.prefs.follow ?? []), ...p.items.map((i) => i.repo)]).filter(valid)
  return (
    <div className="cd-repos">
      {p.page === 'discover' ? (
        <Discover
          {...p}
          names={names}
          key={JSON.stringify(['q', 'repo', 'label', 'lang', 'recent', 'free'].map(param))}
        />
      ) : valid(repo) ? (
        <Repository {...p} repo={repo} key={repo} />
      ) : (
        <Directory {...p} names={names} />
      )}
    </div>
  )
}
function Directory(p: Props & { names: string[] }) {
  const [search, setSearch] = useState('')
  const [only, setOnly] = useState(false)
  const [add, setAdd] = useState(false)
  const [name, setName] = useState('')
  const byRepo = new Map<string, Item[]>()
  for (const i of p.items) {
    const key = lower(i.repo)
    if (!byRepo.has(key)) byRepo.set(key, [])
    byRepo.get(key)!.push(i)
  }
  const needs = new Set(queue(p).map((i) => i.id))
  const cards = p.names
    .filter((r) => (!only || following(p, r)) && lower(r).includes(lower(search)))
    .map((r) => ({ r, rows: (byRepo.get(lower(r)) ?? []).sort(newest) }))
    .sort((a, b) => (b.rows[0]?.updated ?? '').localeCompare(a.rows[0]?.updated ?? ''))
  return (
    <>
      <div className="row wrap">
        <input
          type="search"
          aria-label="Filter repositories"
          placeholder="Filter repositories…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn" aria-pressed={only} onClick={() => setOnly(!only)}>
          <Star />
          Following
        </button>
        <button className="btn primary" onClick={() => setAdd(!add)}>
          <Plus />
          Follow repository
        </button>
      </div>
      {add && (
        <form
          className="panel repo-box"
          onSubmit={(e) => {
            e.preventDefault()
            const r = name.trim()
            if (valid(r)) {
              if (!following(p, r)) p.save({ follow: [...(p.prefs.follow ?? []), r] })
              p.go('repositories?repo=' + r)
            }
          }}
        >
          <div className="row wrap">
            <input
              aria-label="Owner and repository"
              placeholder="owner/repository"
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button className="btn primary" disabled={!valid(name.trim())}>
              Follow locally
            </button>
          </div>
          <small>Enter a public GitHub repository. Your watchlist stays in contriDeck.</small>
        </form>
      )}
      <div className="repo-grid">
        {cards.map(({ r, rows }) => (
          <div className="panel repo-box" key={r}>
            <div className="row">
              <button className="repo-title grow" onClick={() => p.go('repositories?repo=' + r)}>
                <BookMarked className="accent" />
                {r}
              </button>
              <Follow p={p} r={r} />
            </div>
            <small>{rows.length ? 'Updated ' + ago(rows[0].updated) : 'No imported contributions'}</small>
            <div className="repo-data">
              {[
                [rows.filter((i) => i.type === 'pr' && active(i)).length, 'Open PRs'],
                [rows.filter((i) => i.state === 'MERGED').length, 'Merged'],
                [rows.filter((i) => i.type === 'issue' && active(i)).length, 'Issues'],
                [rows.filter((i) => needs.has(i.id)).length, 'Need action'],
              ].map(([n, label]) => (
                <div key={label}>
                  <strong>{n}</strong>
                  <small>{label}</small>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {!cards.length && (
        <p className="muted">No matching repositories. Follow a public repository or change the filters.</p>
      )}
    </>
  )
}

type PublicRepo = {
  description?: string
  language?: string
  stargazers_count: number
  forks_count: number
  archived: boolean
  license?: { spdx_id: string }
  pushed_at?: string
}
type Community = { files?: Record<string, { html_url?: string } | null> }
function Repository(p: Props & { repo: string }) {
  const r = p.repo,
    key = 'repo:' + r,
    base = 'https://github.com/' + r
  const [tab, setTab] = useState(
    new URLSearchParams(p.search ?? location.search).get('tab') === 'notes' ? 'Notes' : 'Overview',
  )
  const [notes, setNotes] = useState(p.prefs.meta?.[key]?.note ?? '')
  const [info, setInfo] = useState<PublicRepo>()
  const [docs, setDocs] = useState<Community>()
  const [failed, setFailed] = useState(false)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    if (p.demo) return
    const ctrl = new AbortController()
    async function load(path: string) {
      const response = await fetch('https://api.github.com/repos/' + r + path, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.any([ctrl.signal, AbortSignal.timeout(12000)]),
      })
      if (!response.ok) throw new Error()
      return response.json()
    }
    load('')
      .then(setInfo)
      .catch(() => {
        if (!ctrl.signal.aborted) setFailed(true)
      })
    load('/community/profile')
      .then(setDocs)
      .catch(() => {
        if (!ctrl.signal.aborted) setMissing(true)
      })
    return () => ctrl.abort()
  }, [r, p.demo])
  const rows = p.items.filter((i) => lower(i.repo) === lower(r)).sort(newest)
  const stats = outcomes(rows)
  const links = Object.entries(docs?.files ?? {}).filter(([, f]) =>
    f?.html_url?.startsWith('https://github.com/'),
  )
  return (
    <>
      <button className="row" onClick={() => p.go('repositories')}>
        <ArrowLeft />
        All repositories
      </button>
      <div className="panel repo-box">
        <div className="row wrap">
          <h2 className="grow">{r}</h2>
          <Follow p={p} r={r} />
          {!p.demo && (
            <a href={base} rel="noreferrer" target="_blank">
              GitHub <ArrowUpRight />
            </a>
          )}
        </div>
        {info ? (
          <>
            <div>
              {info.archived && <strong>Archived · </strong>}
              {info.description}
            </div>
            <details>
              <summary>Repository statistics</summary>
              <div className="row wrap muted">
                <Star />
                {info.stargazers_count} <GitFork />
                {info.forks_count} {info.language} {info.license?.spdx_id}{' '}
                {info.pushed_at && ' · Pushed ' + ago(info.pushed_at)}
              </div>
            </details>
          </>
        ) : (
          !p.demo && (
            <small>
              {failed
                ? 'Public details unavailable. Check the repository name, network or GitHub rate limit.'
                : 'Loading public details…'}
            </small>
          )
        )}
        <div className="row wrap">
          {['Overview', 'Contributions', 'Guidelines', 'Notes'].map((t) => (
            <button className="btn" key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
      </div>
      {tab === 'Overview' && (
        <div className="panel repo-box">
          <h3>Contribution insights</h3>
          <div>
            {rows.length} imported · {stats.merged} merged · {queue({ ...p, items: rows }).length} need action
          </div>
          {stats.median !== null && (
            <div>
              Median time to merge {stats.median.toFixed(1)} days across {stats.n} dated merges.
            </div>
          )}
          {!!rows.length && (
            <small>
              Last updates from {new Date(rows.at(-1)!.updated).toLocaleDateString()} to{' '}
              {new Date(rows[0].updated).toLocaleDateString()} · Your contributions only
            </small>
          )}
          <div className="row wrap">
            {[
              ['Pull requests', 'pull-requests'],
              ['My issues', 'issues'],
              ['Find open issues', 'discover'],
            ].map(([label, path]) => (
              <button key={path} className="btn" onClick={() => p.go(path + '?repo=' + r)}>
                {label}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        </div>
      )}
      {tab === 'Contributions' && (
        <div className="panel">
          {rows.map((i) => (
            <Line key={i.id} p={p} i={i} />
          ))}
          {!rows.length && <p>No contributions imported for this repository.</p>}
        </div>
      )}
      {tab === 'Guidelines' && (
        <div className="panel repo-box">
          <h3>Community files</h3>
          {links.map(([label, file]) => (
            <a key={label} href={file!.html_url} target="_blank" rel="noreferrer">
              {label.replaceAll('_', ' ')} <ArrowUpRight />
            </a>
          ))}
          {!links.length && (
            <small>
              {p.demo
                ? 'Community metadata is unavailable in the demo.'
                : missing || docs
                  ? 'No community files retrieved. Check the repository directly.'
                  : 'Retrieving community profile…'}
            </small>
          )}
          {!p.demo && (
            <a href={base + '/community'} target="_blank" rel="noreferrer">
              Community profile <ArrowUpRight />
            </a>
          )}
          <div>
            Check project setup, tests, commit conventions and AI policy before contributing. Record
            project-specific requirements in Notes.
          </div>
        </div>
      )}
      {tab === 'Notes' && (
        <div className="panel repo-box">
          <label>
            Private repository notes
            <textarea value={notes} maxLength={8000} rows={8} onChange={(e) => setNotes(e.target.value)} />
          </label>
          <button
            className="btn primary"
            disabled={(p.prefs.meta?.[key]?.note ?? '') === notes}
            onClick={() =>
              p.save({ meta: { ...p.prefs.meta, [key]: { ...p.prefs.meta?.[key], note: notes } } })
            }
          >
            Save notes
          </button>
        </div>
      )}
    </>
  )
}

type Opportunity = Item & { assigneeCount?: number; commentCount?: number }
function Discover(p: Props & { names: string[] }) {
  const param = paramsFor(p)
  const [keyword, setKeyword] = useState(param('q'))
  const [repo, setRepo] = useState(valid(param('repo')) ? param('repo') : '')
  const [label, setLabel] = useState(param('label'))
  const [language, setLanguage] = useState(param('lang'))
  const [recent, setRecent] = useState(param('recent') === '1')
  const [unassigned, setUnassigned] = useState(param('free') === '1')
  const [savedOnly, setSavedOnly] = useState(false)
  const [results, setResults] = useState<Opportunity[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [url, setUrl] = useState(() =>
    new URLSearchParams({
      q: keyword,
      repo,
      label,
      lang: language,
      recent: recent ? '1' : '0',
      free: unassigned ? '1' : '0',
    }).toString(),
  )
  const params = new URLSearchParams({
    q: keyword,
    repo,
    label,
    lang: language,
    recent: recent ? '1' : '0',
    free: unassigned ? '1' : '0',
  })
  const saved: Opportunity[] = p.prefs.saved ?? []
  const query = [
    keyword.trim(),
    repo && 'repo:' + repo,
    label && 'label:"' + label + '"',
    language && 'language:"' + language + '"',
    recent && 'updated:>=' + new Date(Date.now() - days * 30).toISOString().slice(0, 10),
    unassigned && 'no:assignee',
  ]
    .filter(Boolean)
    .join(' ')
  const view = 'discover?' + params.toString()
  const stored = p.prefs.views?.some((x) => x.url === view)
  useEffect(() => {
    const arg = new URLSearchParams(url)
    const key = arg.get('q') || '',
      r = arg.get('repo') || '',
      tag = arg.get('label') || '',
      lang = arg.get('lang') || ''
    if (p.demo) {
      const rows = p.items
        .filter((i) => i.type === 'issue' && active(i))
        .map((i, k) => ({
          ...i,
          assigneeCount: i.assigned ? 1 : 0,
          labels: [...(i.labels ?? []), k % 2 ? 'good first issue' : 'help wanted'],
        }))
      setResults(
        rows.filter(
          (i) =>
            (!r || lower(i.repo) === lower(r)) &&
            (!tag || i.labels.includes(tag)) &&
            (!lang || lower(i.language ?? '') === lower(lang)) &&
            (arg.get('free') !== '1' || !i.assigned) &&
            (arg.get('recent') !== '1' || age(i.updated) <= 30) &&
            lower(i.title + ' ' + i.repo).includes(lower(key)),
        ),
      )
      return
    }
    const ctrl = new AbortController()
    setBusy(true)
    setError('')
    fetch('/api/discover?q=' + encodeURIComponent(query), { signal: ctrl.signal })
      .then(async (response) => {
        const data =
          response.status === 502
            ? await (await import('../github.mjs')).discover({ query })
            : await response.json()
        if ((!response.ok && response.status !== 502) || !Array.isArray(data))
          throw new Error(data.error || 'Could not retrieve public issues.')
        if (!ctrl.signal.aborted) setResults(data)
      })
      .catch((e) => {
        if (!ctrl.signal.aborted) setError(e.message)
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false)
      })
    return () => ctrl.abort()
  }, [url, p.demo])
  const rows = savedOnly ? saved : results
  return (
    <>
      <form
        className="panel repo-box"
        onSubmit={(e) => {
          e.preventDefault()
          setSavedOnly(false)
          setUrl(params.toString() + '&retry=' + Date.now())
        }}
      >
        <div className="row wrap">
          <input
            type="search"
            className="grow"
            aria-label="Issue keywords"
            placeholder={p.demo ? 'Search demo issues…' : 'Keywords or GitHub filters, e.g. org:rust-lang'}
            maxLength={160}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button className="btn primary" disabled={busy || query.length > 240}>
            <Search />
            Search
          </button>
        </div>
        <details>
          <summary>
            Search filters{' '}
            {[repo, label, language, recent && 'Recent', unassigned && 'Unassigned']
              .filter(Boolean)
              .join(' · ')}
          </summary>
          <div className="row wrap">
            <select aria-label="Repository" value={repo} onChange={(e) => setRepo(e.target.value)}>
              <option value="">All repositories</option>
              {unique([...p.names, ...(repo ? [repo] : [])]).map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <select aria-label="Label" value={label} onChange={(e) => setLabel(e.target.value)}>
              <option value="">Any label</option>
              {['good first issue', 'help wanted', 'bug', 'enhancement', 'documentation'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <input
              aria-label="Language"
              placeholder="Language"
              value={language}
              maxLength={32}
              onChange={(e) => setLanguage(e.target.value)}
            />
            <label>
              <input type="checkbox" checked={recent} onChange={(e) => setRecent(e.target.checked)} /> Updated
              in 30 days
            </label>
            <label>
              <input type="checkbox" checked={unassigned} onChange={(e) => setUnassigned(e.target.checked)} />{' '}
              Unassigned
            </label>
          </div>
        </details>
        {query.length > 240 && <small>Shorten your query to 240 characters.</small>}
        <div className="row wrap">
          <button
            type="button"
            className="btn"
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly(!savedOnly)}
          >
            <Bookmark />
            Saved issues ({saved.length})
          </button>
          <button
            className="btn"
            type="button"
            disabled={stored}
            onClick={() =>
              p.save({ views: [...(p.prefs.views ?? []), { url: view, name: query || 'Open issues' }] })
            }
          >
            {stored ? 'Search saved' : 'Save search'}
          </button>
        </div>
      </form>
      <small>
        {savedOnly
          ? 'Saved snapshots may have changed. '
          : p.demo
            ? 'Demo opportunities. '
            : 'Up to 30 public issues per search. '}
        Check current assignments, comments, linked work and contribution rules before starting.
      </small>
      {!savedOnly && busy ? (
        <p role="status">Finding open issues…</p>
      ) : !savedOnly && error ? (
        <p role="alert">{error} Try a narrower search.</p>
      ) : (
        <>
          {!rows.length && (
            <p>{savedOnly ? 'Bookmark an issue to return to it here.' : 'No matches. Try fewer filters.'}</p>
          )}
          {rows.map((i) => {
            const on = saved.some((x) => x.id === i.id)
            return (
              <div className="repo-box opportunity" key={i.id}>
                <div className="row">
                  <button className="repo-title grow" onClick={() => p.open(i)}>
                    <CircleDot className="green" />
                    {i.title}
                  </button>
                  <button
                    className="btn"
                    aria-pressed={on}
                    onClick={() => p.save({ saved: on ? saved.filter((x) => x.id !== i.id) : [...saved, i] })}
                  >
                    <Bookmark fill={on ? 'currentColor' : 'none'} />
                    {on ? 'Saved' : 'Save'}
                  </button>
                </div>
                <small>
                  {i.repo} #{i.number} · Opened {ago(i.created)} · Updated {ago(i.updated)} ·{' '}
                  {i.assigneeCount == null
                    ? 'Check assignment'
                    : i.assigneeCount
                      ? 'Already assigned'
                      : 'No listed assignee'}{' '}
                  {i.commentCount != null && ' · ' + i.commentCount + ' comments'}
                </small>
                <div className="row wrap">
                  {p.names.includes(i.repo) && <span className="accent">In your repositories</span>}
                  {i.labels?.slice(0, 3).map((label) => (
                    <span className="tag" key={label}>
                      {label}
                    </span>
                  ))}
                  {age(i.updated) > 90 && <span className="amber">No update in 90 days</span>}
                  {!p.demo && i.url.startsWith('https://github.com/') && (
                    <a href={i.url} target="_blank" rel="noreferrer">
                      Inspect issue <ArrowUpRight />
                    </a>
                  )}
                </div>
              </div>
            )
          })}
        </>
      )}
    </>
  )
}
