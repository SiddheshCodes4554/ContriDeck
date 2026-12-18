import { ReviewEntry, FollowActions } from './Health'
import Markdown from './Markdown'
import { useState, useEffect } from 'react'
import {
  Archive,
  ArchiveRestore,
  Bell,
  Clock3,
  ExternalLink,
  GitPullRequest,
  CircleDot,
  Mail,
  MailOpen,
  Pin,
  PinOff,
  ArrowRight,
} from 'lucide-react'
import type { Props, Item, Meta } from './types'
import { assess, bands } from './engine'
import './detail.css'
import RemoteDetail from './RemoteDetail'

const stages = [
  'Backlog',
  'Investigating',
  'Discussing',
  'Ready to work',
  'In progress',
  'PR submitted',
  'Completed',
  'Not pursuing',
]
const priorities = bands
const date = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const words = (value = 'UNKNOWN') => value.slice(0, 1) + value.slice(1).toLowerCase().replaceAll('_', ' ')
function localDate(iso?: string) {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

function Source({ url, label }: { url?: string; label: string }) {
  if (!url || !/^https:\/\/github\.com\//i.test(url)) return null
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {label} <ExternalLink size={13} />
    </a>
  )
}

type DetailProps = Props & { initialTab?: string; item: Item; close: () => void }
export default function Detail(props: DetailProps) {
  return <Content key={props.item.id} {...props} />
}

function Content(props: DetailProps) {
  const { item, prefs, save, demo, close, initialTab } = props
  const m = prefs.meta?.[item.id] ?? {}
  const [tab, setTab] = useState(initialTab ?? 'Overview')
  const [note, setNote] = useState(m.note ?? '')
  const [title, setTitle] = useState(item.title)
  const [body, setBody] = useState(item.body ?? '')
  const [editing, setEditing] = useState(false)
  const { checks, sha } = item as Item & { checks?: { name: string; state: string }[]; sha?: string }
  const reviews = item.events?.filter((e) =>
    /^(CHANGES_REQUESTED|APPROVED|COMMENTED|DISMISSED|PENDING)\b/.test(e.text),
  )
  const [due, setDue] = useState(localDate(m.due))
  useEffect(() => setDue(localDate(m.due)), [m.due])
  const update = (patch: Partial<Meta>) => save({ meta: { ...prefs.meta, [item.id]: { ...m, ...patch } } })
  const pr = item.type === 'pr'
  const local = !item.number || !!prefs.ideas?.some((i) => i.id === item.id)
  const link = demo || local ? '' : item.url
  const status = assess(item, m)
  const read = m.read === item.updated
  const archived = m.archive === item.updated
  const snoozed = m.snooze && Date.parse(m.snooze) > Date.now()
  const Kind = pr ? GitPullRequest : CircleDot
  const remote = link ? (pr ? ['Conversation', 'Inline feedback', 'Files', 'Commits'] : ['Conversation']) : []
  const tabs = [
    'Overview',
    ...(!local ? ['Timeline'] : []),
    ...(pr ? ['Reviews', 'Checks'] : []),
    ...(!local ? ['Follow-up'] : []),
    ...remote,
    'Notes',
  ]
  return (
    <div className="cd-detail">
      <div className="cd-repo">
        <Kind size={16} />
        {item.repo} {local ? '· Private idea' : '#' + item.number}
      </div>
      <h2>{item.title}</h2>
      <div className="cd-actions">
        {!local && <span className="cd-state">{words(item.state)}</span>}
        {item.author && <span>@{item.author}</span>}
        <Source url={link} label="Open in GitHub" />
        {demo && <span className="muted">Demo data</span>}
      </div>
      <div className="cd-tabs">
        {tabs.map((t) => (
          <button type="button" key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t}
            {t === 'Notes' && note !== (m.note ?? '') ? ' *' : ''}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <>
          {!local && (
            <div className="cd-next">
              <strong>{status.reason}</strong>
              <p>
                <ArrowRight size={14} /> {status.next}
              </p>
              {pr && item.review === 'CHANGES_REQUESTED' && (
                <button className="accent" onClick={() => setTab('Reviews')}>
                  View review feedback →
                </button>
              )}
              {pr && item.ci === 'FAILING' && (
                <button className="accent" onClick={() => setTab('Checks')}>
                  Inspect failing checks →
                </button>
              )}
              <details>
                <summary>
                  {status.priority} priority · {words(status.owner)} · Why?
                </summary>
                <p>{status.signals.join(' · ') || status.reason}</p>
                <p>
                  Rules v{status.version} · {status.score} sorting points
                </p>
              </details>
            </div>
          )}
          <dl>
            {pr && (
              <>
                <dt>Review</dt>
                <dd>{words(item.review)}</dd>
                <dt>Checks</dt>
                <dd>{words(item.ci)}</dd>
                <dt>Mergeability</dt>
                <dd>{words(item.merge)}</dd>
                <dt>Open threads</dt>
                <dd>{item.threads ?? 'Unknown'}</dd>
              </>
            )}
            {item.assigned && (
              <>
                <dt>Assignment</dt>
                <dd>Assigned to you</dd>
              </>
            )}
            {!!item.labels?.length && (
              <>
                <dt>Labels</dt>
                <dd>{item.labels.join(' · ')}</dd>
              </>
            )}
            <dt>Created</dt>
            <dd>{date(item.created)}</dd>
            <dt>Updated</dt>
            <dd>{date(item.updated)}</dd>
            {item.mergedAt && (
              <>
                <dt>Merged</dt>
                <dd>{date(item.mergedAt)}</dd>
              </>
            )}
          </dl>
          {pr && link && (
            <div className="cd-actions">
              <Source url={link + '/files'} label="Changed files" />
              <Source url={link + '/commits'} label="Commits" />
            </div>
          )}
          {!editing && item.body && (
            <details open={local}>
              <summary>{local ? 'Issue plan' : 'Description'}</summary>
              <Markdown body={item.body} repo={item.repo} />
            </details>
          )}
          {local &&
            (editing ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  save({
                    ideas: prefs.ideas?.map((i) =>
                      i.id === item.id
                        ? { ...i, title: title.trim(), body, updated: new Date().toISOString() }
                        : i,
                    ),
                  })
                  setEditing(false)
                }}
              >
                <label>
                  Title
                  <input value={title} required maxLength={300} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label>
                  Issue plan
                  <textarea
                    value={body}
                    rows={10}
                    maxLength={12000}
                    onChange={(e) => setBody(e.target.value)}
                  />
                </label>
                <div className="cd-actions">
                  <button className="btn primary" disabled={!title.trim()}>
                    Save plan
                  </button>
                  <button type="button" className="btn" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="cd-actions">
                <button
                  className="btn"
                  onClick={() => {
                    setTitle(item.title)
                    setBody(item.body ?? '')
                    setEditing(true)
                  }}
                >
                  Edit plan
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    if (!window.confirm('Delete this issue plan and its private notes permanently?')) return
                    const meta = { ...prefs.meta }
                    delete meta[item.id]
                    save({ ideas: prefs.ideas?.filter((i) => i.id !== item.id), meta })
                    close()
                  }}
                >
                  Delete plan
                </button>
              </div>
            ))}
        </>
      )}

      {tab === 'Follow-up' && (
        <>
          <h3>Private follow-up</h3>
          <p>
            {m.due
              ? 'Reminder set for ' + date(m.due)
              : 'Use Actions & reminders below to choose a specific date.'}
          </p>
          <FollowActions p={props} i={item} />
        </>
      )}
      {remote.includes(tab) && <RemoteDetail key={tab} item={item} tab={tab} />}
      {tab === 'Timeline' && (
        <>
          <h3>Recent conversation</h3>
          {!item.events?.length && <p className="muted">No conversation imported.</p>}
          {item.events?.map((event, i) => (
            <article key={i}>
              <strong>{event.actor}</strong> · <time>{date(event.at)}</time>
              <Markdown body={event.text} repo={item.repo} />
              {!demo && <Source url={event.url} label="View source" />}
            </article>
          ))}
          <Source url={link} label="Full conversation" />
        </>
      )}
      {tab === 'Reviews' && (
        <>
          <h3>
            {words(item.review)} · {item.threads ?? 'Unknown'} unresolved threads
          </h3>
          {item.conversations?.map((c) => (
            <ReviewEntry key={c.id} c={c} p={props} i={item} />
          ))}
          {item.partialThreads && <p>Partial thread preview. Open GitHub for all replies.</p>}
          {reviews?.map((event, i) => (
            <article key={i}>
              <strong>{event.actor}</strong> · <time>{date(event.at)}</time>
              <Markdown body={event.text} repo={item.repo} />
              {!demo && <Source url={event.url} label="View review" />}
            </article>
          ))}
          {!reviews?.length && <p className="muted">No individual reviews imported.</p>}
          <Source url={link} label="Review discussion" />
        </>
      )}
      {tab === 'Checks' && (
        <>
          <h3>Checks · {words(item.ci)}</h3>
          {sha && <code title={sha}>{sha.slice(0, 12)}</code>}
          {checks
            ?.slice()
            .sort((a, b) => Number(/FAIL|ERROR/.test(b.state)) - Number(/FAIL|ERROR/.test(a.state)))
            .map((check, i) => (
              <article key={i}>
                {check.name} · <strong>{words(check.state)}</strong>
              </article>
            ))}
          <p className="muted">
            Mergeability is tracked separately. The latest imported merge state is{' '}
            {words(item.merge).toLowerCase()}.
          </p>
          <Source url={link && link + '/checks'} label="View check runs" />
        </>
      )}
      {tab === 'Notes' && (
        <>
          <label>
            Private notes · Never posted to GitHub
            <textarea
              rows={7}
              maxLength={8000}
              value={note}
              placeholder="What should you do next?"
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn primary"
            disabled={note === (m.note ?? '')}
            onClick={() => update({ note })}
          >
            {note === (m.note ?? '') && note ? 'Saved' : 'Save note'}
          </button>
        </>
      )}

      <details className="cd-personal">
        <summary>Actions & reminders</summary>
        <p className="muted">These changes stay in contriDeck.</p>
        <div className="cd-actions">
          <button className="btn" onClick={() => update({ pin: !m.pin })}>
            {m.pin ? <PinOff /> : <Pin />}
            {m.pin ? 'Unpin' : 'Pin'}
          </button>
          <button className="btn" onClick={() => update({ read: read ? undefined : item.updated })}>
            {read ? <Mail /> : <MailOpen />}
            {read ? 'Mark unread' : 'Mark read'}
          </button>
          <button
            className="btn"
            onClick={() =>
              update({ snooze: snoozed ? undefined : new Date(Date.now() + 86400000).toISOString() })
            }
          >
            <Clock3 />
            {snoozed ? 'Unsnooze' : 'Snooze 24h'}
          </button>
          <button className="btn" onClick={() => update({ archive: archived ? undefined : item.updated })}>
            {archived ? <ArchiveRestore /> : <Archive />}
            {archived ? 'Restore' : 'Archive'}
          </button>
        </div>
        {snoozed && m.snooze && <p className="muted">Snoozed until {date(m.snooze)}</p>}
        <div className="cd-actions">
          <label>
            Priority
            <select
              value={m.priority ?? ''}
              onChange={(e) => update({ priority: e.target.value || undefined })}
            >
              <option value="">Automatic</option>
              {priorities.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          {!pr && (
            <label>
              Issue stage
              <select value={m.stage ?? ''} onChange={(e) => update({ stage: e.target.value || undefined })}>
                <option value="">No stage</option>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <form
          className="cd-actions"
          onSubmit={(e) => {
            e.preventDefault()
            update({ due: new Date(due).toISOString() })
          }}
        >
          <label>
            Follow-up in local time
            <input type="datetime-local" required value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
          <button className="btn" disabled={!due || due === localDate(m.due)}>
            <Bell />
            {m.due ? 'Update' : 'Set reminder'}
          </button>
          {m.due && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setDue('')
                update({ due: undefined })
              }}
            >
              Clear
            </button>
          )}
        </form>
        {m.due && <p className="muted">Reminder set for {date(m.due)}</p>}
      </details>
    </div>
  )
}
