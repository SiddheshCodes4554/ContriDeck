import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Building2, GitMerge, GitPullRequest, Search, Star } from 'lucide-react'
import { ago } from './engine'
import { organizationSummaries, ownerKey, validOwner, type OrganizationSummary } from './organizationModel'
import { Line } from './ui'
import type { Props } from './types'
import './organizations.css'

const rateLabel = (org: OrganizationSummary) => org.rate === null ? '—' : `${org.rate}%`
const medianLabel = (org: OrganizationSummary) => org.median === null ? '—' : `${org.median.toFixed(1)}d`

export default function Organizations(p: Props) {
  const [search, setSearch] = useState('')
  const [onlyWatchlist, setOnlyWatchlist] = useState(false)
  const [sort, setSort] = useState('attention')
  const [newOwner, setNewOwner] = useState('')
  const summaries = useMemo(() => organizationSummaries(p.items, p.prefs), [p.items, p.prefs])
  const selection = new URLSearchParams(p.search ?? location.search).get('owner')
  const selected = summaries.find((org) => org.key === ownerKey(selection ?? ''))
  const watchlist = p.prefs.organizationWatchlist ?? []
  const toggle = (org: OrganizationSummary) => p.save({ organizationWatchlist: org.watched
    ? watchlist.filter((name) => ownerKey(name) !== org.key) : [...watchlist, org.key] })
  const openOwner = (key: string) => p.go('organizations?owner=' + encodeURIComponent(key))
  const watchButton = (org: OrganizationSummary) => <button className="btn org-watch" aria-pressed={org.watched}
    aria-label={`${org.watched ? 'Remove from' : 'Add to'} watchlist: ${org.name}`} onClick={() => toggle(org)}>
    <Star fill={org.watched ? 'currentColor' : 'none'} />{org.watched ? 'Watching' : 'Watch'}
  </button>
  const visible = summaries.filter((org) => (!onlyWatchlist || org.watched) &&
    `${org.name} ${org.repositories.join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => {
      const diff = sort === 'merged' ? b.merged - a.merged
        : sort === 'rate' ? (b.rate ?? -1) - (a.rate ?? -1)
        : sort === 'recent' ? (b.latest ?? '').localeCompare(a.latest ?? '')
        : b.actionable.length - a.actionable.length || b.openPrs - a.openPrs
      return diff || a.name.localeCompare(b.name)
    })

  function addOwner(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const key = ownerKey(newOwner)
    if (!validOwner(key)) return
    if (!watchlist.some((name) => ownerKey(name) === key)) p.save({ organizationWatchlist: [...watchlist, key] })
    setNewOwner('')
    openOwner(key)
  }

  return <div className="org-center">
    <p className="org-scope">{p.demo ? 'Practice with sample data. ' : ''}Compare your imported contributions by GitHub owner. These statistics reflect your own history, not an organization's overall performance or acceptance rate.</p>
    {selection ? <>
      <button className="btn org-back" onClick={() => p.go('organizations')}><ArrowLeft /> All organizations</button>
      {selected ? <>
        <section className="panel org-profile">
          <div className="org-owner-head">
            <span className="org-avatar"><Building2 /></span>
            <div className="grow"><h2>{selected.name}</h2><small>{selected.repositories.length} tracked repositories</small></div>
            {watchButton(selected)}
          </div>
          <div className="org-metrics">
            <Metric label="Open PRs" value={selected.openPrs} />
            <Metric label="Merged PRs" value={selected.merged} />
            <Metric label="Needs action" value={selected.actionable.length} />
            <Metric label="Your merge rate" value={rateLabel(selected)} detail={`${selected.terminal} completed PRs`} />
            <Metric label="Your median merge time" value={medianLabel(selected)} detail={`${selected.n} timed merges`} />
          </div>
          <div className="row wrap"><a className="btn" href={`https://github.com/${selected.key}`} target="_blank" rel="noreferrer">GitHub profile <ArrowUpRight /></a>
            <button className="btn" onClick={() => p.go('discover?q=' + encodeURIComponent('user:' + selected.key))}>Discover issues <ArrowRight /></button></div>
        </section>
        {!selected.items.length && <div className="panel org-empty"><Building2 /><h3>No imported contributions yet</h3><p>This owner is in your workspace. Contributions will appear here after they are imported.</p></div>}
        {!!selected.repositories.length && <section className="panel org-section">
          <h3>Repositories</h3>
          {selected.repositories.map((repo) => {
            const rows = selected.items.filter((i) => i.repo.toLowerCase() === repo.toLowerCase())
            return <button className="org-repo-row" key={repo} onClick={() => p.go('repositories?repo=' + encodeURIComponent(repo))}>
              <span>{repo}</span><small>{rows.filter((i) => i.state === 'MERGED').length} merged · {rows.length} imported</small><ArrowRight />
            </button>
          })}
        </section>}
        {!!selected.actionable.length && <section className="panel org-section"><h3>Needs your attention <span className="org-count">{selected.actionable.length}</span></h3>
          {selected.actionable.map((i) => <Line key={i.id} p={p} i={i} action />)}
        </section>}
        {!!selected.items.length && <section className="panel org-section"><h3>Recent contributions</h3>
          {selected.items.slice(0, 10).map((i) => <Line key={i.id} p={p} i={i} />)}
        </section>}
      </> : <div className="panel org-empty"><h3>Owner not in this workspace</h3><p>Return to the directory to add an owner to your watchlist.</p></div>}
    </> : <>
      <section className="panel org-overview">
        <Metric label="GitHub owners" value={summaries.length} />
        <Metric label="Watchlist" value={summaries.filter((org) => org.watched).length} />
        <Metric label="Merged PRs" value={summaries.reduce((n, org) => n + org.merged, 0)} />
        <Metric label="Needs action" value={summaries.reduce((n, org) => n + org.actionable.length, 0)} />
      </section>
      <div className="org-toolbar">
        <label className="org-search"><Search /><input type="search" placeholder="Search owners or repositories" aria-label="Search organizations" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <select aria-label="Sort organizations" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="attention">Needs attention</option><option value="merged">Most merged PRs</option><option value="rate">Your merge rate</option><option value="recent">Recent activity</option>
        </select>
        <button className="btn org-watch" aria-pressed={onlyWatchlist} onClick={() => setOnlyWatchlist(!onlyWatchlist)}><Star fill={onlyWatchlist ? 'currentColor' : 'none'} /> Watchlist only</button>
      </div>
      <form className="org-add" onSubmit={addOwner}>
        <label htmlFor="org-new-owner">Add to watchlist</label>
        <input id="org-new-owner" placeholder="GitHub owner, e.g. sugarlabs" value={newOwner} onChange={(e) => setNewOwner(e.target.value)} maxLength={39} />
        <button className="btn primary" disabled={!validOwner(ownerKey(newOwner))}>Add owner</button>
      </form>
      <div className="org-grid">
        {visible.map((org) => <article key={org.key} className="panel org-card">
          <div className="org-owner-head"><span className="org-avatar"><Building2 /></span><div className="grow"><button className="org-title" onClick={() => openOwner(org.key)}>{org.name}</button><small>{org.repositories.length} {org.repositories.length === 1 ? 'repository' : 'repositories'} · {org.latest ? `Updated ${ago(org.latest)}${['now', 'unknown'].includes(ago(org.latest)) ? '' : ' ago'}` : 'No imported activity'}</small></div>{watchButton(org)}</div>
          <div className="org-metrics org-card-metrics"><Metric label="Open PRs" value={org.openPrs} /><Metric label="Merged" value={org.merged} /><Metric label="Your merge rate" value={rateLabel(org)} detail={`${org.terminal} completed`} /></div>
          {org.terminal > 0 && <div className="org-rate" role="img" aria-label={`${org.merged} of ${org.terminal} completed PRs merged`}><span style={{ width: `${org.rate}%` }} /></div>}
          <div className="org-card-footer"><span><GitPullRequest /> {org.actionable.length} need action</span><span><GitMerge /> {org.waiting} awaiting review</span></div>
          <button className="org-view" onClick={() => openOwner(org.key)}>View contribution details <ArrowRight /></button>
        </article>)}
      </div>
      {!visible.length && <div className="panel org-empty"><Building2 /><h3>{summaries.length ? 'No matching owners' : 'Your organization workspace is empty'}</h3><p>{summaries.length ? 'Change the search or watchlist filter.' : 'Connect GitHub to import public contributions, or add an owner to your watchlist.'}</p></div>}
    </>}
  </div>
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return <div className="org-metric"><small>{label}</small><strong>{value}</strong>{detail && <small>{detail}</small>}</div>
}
