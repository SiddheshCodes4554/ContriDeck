import { useState } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Download,
  Plus,
  Trash2,
  Target,
  NotebookPen,
  LockKeyhole,
} from 'lucide-react'
import type { Item, Props } from './types'
import './journey.css'

const source = 'https://developers.google.com/open-source/gsoc/timeline'
const verified = '2026-12-15'
const schedule = [
  ['2027-01-18T18:00:00Z', 'Organization applications open'],
  ['2027-02-02T18:00:00Z', 'Organization applications close'],
  ['2027-02-18T18:00:00Z', 'Organizations announced'],
  ['2027-02-18', 'Discuss ideas through March 14'],
  ['2027-03-15T18:00:00Z', 'Contributor applications open'],
  ['2027-03-30T18:00:00Z', 'Contributor deadline'],
  ['2027-04-29T18:00:00Z', 'Projects announced'],
  ['2027-05-24', 'Coding begins'],
]
const stages = [
  'Exploring',
  'Learning the codebase',
  'Initial contributions',
  'Consistent involvement',
  'Discussing ideas',
  'Preparing proposal',
  'Proposal submitted',
  'Application outcome',
]
const fields = {
  evidence: 'Past participation & announcement links',
  fit: 'Skills, interest & availability',
  ideas: 'Project ideas',
  community: 'Channels & contribution guidelines',
  interactions: 'Mentor discussions, questions & follow-ups',
  proposal: 'Proposal notes',
}
type Org = { name: string; repos: string; stage: string; status: string } & Partial<
  Record<keyof typeof fields, string>
>
type Program = { name: string; orgs: Org[]; dates: string[][] }
type JourneyData = { programs?: Program[]; active?: number; bio?: string; featured?: Record<string, string> }
const initial: Program[] = [{ name: 'Google Summer of Code 2027', orgs: [], dates: schedule }]
type Context = Props & { data: JourneyData; update: (patch: Partial<JourneyData>) => void }

export default function Journey(props: Props) {
  const data = (props.prefs.journey ?? {}) as JourneyData
  const context = {
    ...props,
    data,
    update: (patch: Partial<JourneyData>) => props.save({ journey: { ...data, ...patch } }),
  }
  return (
    <div className="journey">
      {props.page === 'portfolio' ? (
        <Portfolio {...context} />
      ) : props.page === 'goals' ? (
        <Goals {...props} />
      ) : (
        <Programs {...context} />
      )}
    </div>
  )
}

function Goals({ prefs, save, items, open, go }: Props) {
  const goals = prefs.goals ?? []
  const planning = [
    ...new Map([...items, ...(prefs.ideas ?? []), ...(prefs.saved ?? [])].map((i) => [i.id, i])).values(),
  ]
    .filter((i) => prefs.meta?.[i.id]?.due || prefs.meta?.[i.id]?.note)
    .sort((a, b) => (prefs.meta?.[a.id]?.due || 'z').localeCompare(prefs.meta?.[b.id]?.due || 'z'))
  const notes = Object.entries(prefs.meta ?? {}).filter(([key, m]) => key.startsWith('repo:') && m.note)
  const count = goals.filter((g) => g.done).length
  const today = new Date().toLocaleDateString('sv-SE')
  return (
    <section className="panel">
      <h2>
        <Target size={18} /> Preparation goals{' '}
        <small>
          {count} / {goals.length}
        </small>
      </h2>
      <progress value={count} max={goals.length || 1} aria-label="Goals completed" />
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const title = String(form.get('title')).trim()
          if (!title) return
          save({ goals: [...goals, { title, date: String(form.get('date')), done: false }] })
          e.currentTarget.reset()
        }}
      >
        <input
          name="title"
          required
          aria-label="Goal"
          maxLength={180}
          placeholder="What will you work on next?"
        />
        <input name="date" aria-label="Target date" type="date" />
        <button className="btn primary">
          <Plus size={15} /> Add goal
        </button>
      </form>
      {!goals.length && (
        <p className="muted">Start with a concrete task, like running a repository’s tests locally.</p>
      )}
      {['Overdue', 'Today', 'Upcoming', 'No due date', 'Completed'].map((bucket) => {
        const entries = goals
          .map((g, i) => ({ g, i }))
          .filter(
            ({ g }) =>
              bucket ===
              (g.done
                ? 'Completed'
                : !g.date
                  ? 'No due date'
                  : g.date < today
                    ? 'Overdue'
                    : g.date === today
                      ? 'Today'
                      : 'Upcoming'),
          )
          .sort((a, b) => a.g.date.localeCompare(b.g.date))
        return entries.length ? (
          <div key={bucket}>
            <h3>{bucket}</h3>
            {entries.map(({ g, i }) => (
              <div className="jline" key={i}>
                <label className="row">
                  <input
                    type="checkbox"
                    checked={g.done}
                    onChange={() =>
                      save({ goals: goals.map((x, j) => (i === j ? { ...x, done: !x.done } : x)) })
                    }
                  />
                  {g.done ? <s>{g.title}</s> : g.title}
                </label>
                <small>
                  {!g.done && g.date && g.date < today ? 'Overdue · ' : ''}
                  {g.date}
                </small>
                <button
                  className="btn"
                  title="Delete goal"
                  aria-label={'Delete ' + g.title}
                  onClick={() => save({ goals: goals.filter((_, j) => i !== j) })}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : null
      })}
      <h3>Private notes & follow-ups</h3>
      {!planning.length && !notes.length && (
        <p className="muted">
          Open a contribution to save a note or set a reminder. Repository notes also appear here.
        </p>
      )}
      {planning.map((i) => (
        <button className="lineItem" key={i.id} onClick={() => open(i)}>
          <span className="grow">
            <strong>{i.title}</strong>
            <small>
              {i.repo} · {prefs.meta?.[i.id]?.note}
            </small>
          </span>
          {prefs.meta?.[i.id]?.due && <small>{new Date(prefs.meta[i.id].due!).toLocaleDateString()}</small>}
        </button>
      ))}
      {notes.map(([key, m]) => (
        <button
          key={key}
          className="lineItem"
          onClick={() => go('repositories?repo=' + encodeURIComponent(key.slice(5)) + '&tab=notes')}
        >
          <span className="grow">
            <strong>{key.slice(5)}</strong>
            <small>{m.note}</small>
          </span>
        </button>
      ))}
    </section>
  )
}

function Programs({ data, update, items, prefs, go, open, demo }: Context) {
  const programs = data.programs ?? initial
  const index = data.active ?? 0
  const { orgs, dates } = programs[index]
  const edit = (patch: Partial<Program>) =>
    update({ programs: programs.map((p, i) => (index === i ? { ...p, ...patch } : p)) })
  const [adding, setAdding] = useState(false)
  const goals = prefs.goals ?? []
  const now = Date.now()
  const next = dates.find(([time]) => Date.parse(time.length === 10 ? time + 'T23:59:59' : time) >= now)
  return (
    <>
      <div className="row">
        <select
          aria-label="Program edition"
          value={index}
          onChange={(e) => update({ active: Number(e.target.value) })}
        >
          {programs.map((p, i) => (
            <option key={i} value={i}>
              {p.name}
            </option>
          ))}
        </select>
        <button className="btn" onClick={() => setAdding(!adding)}>
          {adding ? (
            'Cancel'
          ) : (
            <>
              <Plus size={14} /> New program
            </>
          )}
        </button>
        <button className="btn" onClick={() => go('/app/goals')}>
          <Target size={15} /> Goals · {goals.filter((g) => g.done).length}/{goals.length}
        </button>
      </div>
      {adding && (
        <form
          className="row panel"
          onSubmit={(e) => {
            e.preventDefault()
            const name = String(new FormData(e.currentTarget).get('name')).trim()
            if (!name || programs.some((p) => p.name === name)) return
            update({ programs: [...programs, { name, orgs: [], dates: [] }], active: programs.length })
            setAdding(false)
          }}
        >
          <input
            aria-label="Program and year"
            name="name"
            required
            placeholder="Program name and year"
            maxLength={80}
          />
          <button className="btn primary">Create</button>
        </form>
      )}
      <div className="planStrip">
        {next && (
          <div>
            <small>Next milestone</small>
            <strong>{next[1]}</strong> · {next[0].slice(0, 10)}
          </div>
        )}
        <button onClick={() => go('goals')}>
          <Target />
          {goals.find((g) => !g.done)?.title || 'Plan a preparation task'} →
        </button>
      </div>
      <div className="jgrid" key={index}>
        <section className="panel">
          <h2>
            <NotebookPen size={17} /> Organization watchlist <small>{orgs.length}</small>
          </h2>
          <p className="muted">
            Compare your preparation here. A watchlist entry doesn’t confirm participation.
          </p>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              const name = String(new FormData(e.currentTarget).get('org')).trim()
              if (!name || orgs.some((o) => o.name.toLowerCase() === name.toLowerCase())) return
              edit({ orgs: [...orgs, { name, repos: '', stage: stages[0], status: 'Not confirmed' }] })
              e.currentTarget.reset()
            }}
          >
            <input
              name="org"
              aria-label="Organization name"
              placeholder="GitHub organization"
              required
              maxLength={80}
            />
            <button className="btn primary">
              <Plus size={14} /> Track
            </button>
          </form>
          {orgs.map((o, i) => {
            const repos = o.repos
              .toLowerCase()
              .split(/[,\s]+/)
              .filter(Boolean)
            const work = items.filter(
              (x) =>
                (publicItem(x) || (demo && x.id.startsWith('demo'))) &&
                (repos.length
                  ? repos.includes(x.repo.toLowerCase())
                  : x.repo.split('/')[0].toLowerCase() === o.name.toLowerCase()),
            )
            const active = work.filter((x) => x.state === 'OPEN' || x.state === 'DRAFT')
            return (
              <details key={o.name}>
                <summary>
                  <strong>{o.name}</strong> · {o.stage}
                  <small>
                    {o.status} · {active.length} open · {work.filter((x) => x.state === 'MERGED').length}{' '}
                    merged · {active.filter((x) => x.review === 'CHANGES_REQUESTED' || x.threads).length} with
                    feedback
                  </small>
                  {o.fit && <small>{o.fit}</small>}
                  {o.ideas && <small>{o.ideas}</small>}
                </summary>
                {active.map((x) => (
                  <button className="jlink" key={x.id} onClick={() => open(x)}>
                    {x.repo} #{x.number} · {x.title}
                  </button>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const values = Object.fromEntries(new FormData(e.currentTarget))
                    edit({ orgs: orgs.map((org, j) => (j === i ? { ...org, ...values } : org)) })
                    e.currentTarget.closest('details')?.removeAttribute('open')
                  }}
                >
                  <label>
                    Preparation stage
                    <select name="stage" defaultValue={o.stage}>
                      {stages.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Personal classification
                    <select name="status" defaultValue={o.status}>
                      {['Not confirmed', 'Candidate', 'Historical participant', 'No longer considering'].map(
                        (s) => (
                          <option key={s}>{s}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <label>
                    Repositories · defaults to all under this owner
                    <input name="repos" defaultValue={o.repos} placeholder="owner/repo, owner/another" />
                  </label>
                  {Object.entries(fields).map(([key, title]) => (
                    <label key={key}>
                      {title}
                      <textarea name={key} defaultValue={o[key as keyof typeof fields]} maxLength={6000} />
                    </label>
                  ))}
                  <div className="row">
                    <button className="btn primary">Save preparation</button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        if (confirm('Remove this organization and its notes?'))
                          edit({ orgs: orgs.filter((_, j) => i !== j) })
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </form>
              </details>
            )
          })}
        </section>
        <section className="panel">
          <h2>
            <CalendarDays size={17} /> Timeline
          </h2>
          <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
          {dates.map((d, i) => {
            const timed = d[0].length > 10
            const date = new Date(timed ? d[0] : d[0] + 'T00:00')
            return (
              <div key={i} className={'jdate ' + (next === d ? 'jnext' : '')}>
                <small>
                  {date.toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    ...(timed ? { hour: 'numeric', minute: '2-digit' } : {}),
                  })}
                  {next === d ? ' · Up next' : ''}
                </small>
                {d[1]}
              </div>
            )
          })}
          {index === 0 ? (
            <a className="jlink" target="_blank" rel="noreferrer" href={source}>
              Official dates · checked {verified} <ArrowUpRight size={14} />
            </a>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                edit({
                  dates: [...dates, [String(f.get('date')), String(f.get('event'))]].sort((a, b) =>
                    a[0].localeCompare(b[0]),
                  ),
                })
                e.currentTarget.reset()
              }}
            >
              <label>
                Milestone
                <input name="event" required />
              </label>
              <label>
                Date
                <input type="date" name="date" required />
              </label>
              <button className="btn">Add milestone</button>
            </form>
          )}
        </section>
      </div>
    </>
  )
}

function escapeMarkdown(value: string) {
  return value.replace(/[\r\n]+/g, ' ').replace(/[\\`*_[\]<>#()!|~]/g, '\\$&')
}
function publicItem(item: Item) {
  return /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(pull|issues)\/\d+$/.test(item.url)
}
function Portfolio({ items, data, login, update, demo }: Context) {
  const [bio, setBio] = useState(data.bio ?? '')
  const [featured, setFeatured] = useState(data.featured ?? {})
  const [search, setSearch] = useState('')
  const [preview, setPreview] = useState(false)
  const [dirty, setDirty] = useState(false)
  const available = items.filter((x) => publicItem(x) || (demo && x.id.startsWith('demo')))
  const selected = available.filter((x) => Object.hasOwn(featured, x.id))
  const markdown = [
    '# ' + (demo ? 'Demo · ' : '') + escapeMarkdown(login) + ' · Open source',
    escapeMarkdown(bio),
    ...selected.map(
      (x) =>
        '## ' +
        (publicItem(x) ? '[' + escapeMarkdown(x.title) + '](' + x.url + ')' : escapeMarkdown(x.title)) +
        '\n\n' +
        escapeMarkdown(x.repo) +
        ' #' +
        x.number +
        ' · ' +
        x.state +
        (x.language ? ' · ' + escapeMarkdown(x.language) : '') +
        '\n\n' +
        escapeMarkdown(featured[x.id]),
    ),
  ].join('\n\n')
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }))
    a.download = 'contriDeck-portfolio.md'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  }
  return (
    <section className="panel">
      <h2>
        <LockKeyhole size={16} /> Private portfolio <small>{selected.length} selected</small>
      </h2>
      <p className="muted">
        Only your introduction, selected public contributions and descriptions go into the file. Nothing is
        published.
      </p>
      <div className="row">
        <button className="btn" onClick={() => setPreview(!preview)}>
          {preview ? 'Edit selection' : 'Preview Markdown'}
        </button>
        {preview && (
          <button className="btn primary" disabled={!selected.length} onClick={download}>
            <Download size={15} /> Export Markdown
          </button>
        )}
        {dirty && (
          <button
            className="btn primary"
            onClick={() => {
              update({ bio, featured })
              setDirty(false)
            }}
          >
            <Check size={14} /> Save draft
          </button>
        )}
      </div>
      {preview ? (
        <pre>{markdown}</pre>
      ) : (
        <>
          <label>
            Introduction
            <textarea
              maxLength={1200}
              placeholder="Share your interests and the technologies you work with."
              value={bio}
              onChange={(e) => {
                setBio(e.target.value)
                setDirty(true)
              }}
            />
          </label>
          <input
            type="search"
            aria-label="Filter contributions"
            value={search}
            placeholder="Filter by title or repository"
            onChange={(e) => setSearch(e.target.value)}
          />
          {!available.length && <p>No public contributions available yet.</p>}
          {available
            .filter((x) => (x.title + ' ' + x.repo).toLowerCase().includes(search.toLowerCase()))
            .map((x) => {
              const checked = Object.hasOwn(featured, x.id)
              return (
                <div className="jwork" key={x.id}>
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = { ...featured }
                        if (checked) delete next[x.id]
                        else next[x.id] = ''
                        setFeatured(next)
                        setDirty(true)
                      }}
                    />
                    <span>
                      {x.title}
                      <small>
                        {x.repo} #{x.number} · {x.state}
                      </small>
                    </span>
                  </label>
                  {checked && (
                    <textarea
                      aria-label={'Description for ' + x.title}
                      value={featured[x.id]}
                      maxLength={2000}
                      placeholder="What did you contribute and why did it matter?"
                      onChange={(e) => {
                        setFeatured({ ...featured, [x.id]: e.target.value })
                        setDirty(true)
                      }}
                    />
                  )}
                </div>
              )
            })}
        </>
      )}
    </section>
  )
}
