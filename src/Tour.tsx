import Health from './Health'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Map,
  Search,
  MousePointerClick,
  GitPullRequest,
  NotebookPen,
} from 'lucide-react'
import { nav, Overview, Timeline, Modal } from './ui'
import { seed } from './demo'
import Lists from './Lists'
import Detail from './Detail'
import Repos from './Repos'
import Analytics from './Analytics'
import Journey from './Journey'
import type { Item, Prefs, Props } from './types'
import './tour.css'

// Each lesson points at the actual control in a disposable workspace.
const lessons = [
  [
    'overview',
    'Read your dashboard',
    'Use the sidebar or the menu on mobile to switch pages. Select Merged PRs to see what shipped. Open work, recent events and active repositories are below the summary.',
    '.summaryGrid button:nth-child(3)',
  ],
  [
    'inbox',
    'Decide what to do next',
    'Switch to Waiting to separate reviewer and CI delays from your own tasks. Return to Needs action for the next step on each item.',
    '.views button:nth-child(2)',
  ],
  [
    'detail',
    'Investigate a pull request',
    'Open Reviews to read the feedback, then Checks for CI. On a connected PR, Open in GitHub takes you to the source.',
    '.cd-tabs',
  ],
  [
    'notes',
    'Keep a private follow-up',
    'Write a practice note and save it. Expand Actions & reminders to set a date, pin, snooze, mark read or archive. These actions stay in contriDeck.',
    '.cd-detail textarea',
  ],
  [
    'pull-requests',
    'Find and save a view',
    'Choose a repository, then use the bookmark to save this view in the sidebar. Filters, sorting and list, table or board layouts help narrow the queue.',
    '.toolbar [aria-label="Save view"]',
  ],
  [
    'issues',
    'Plan an issue',
    'Try Assigned or create a private Idea. Open an issue and use Actions & reminders to change your personal stage. This never changes the GitHub issue.',
    '.views button:nth-child(2)',
  ],
  [
    'repositories',
    'Follow a project',
    'Follow a repository to pin it in navigation. Select its name for your contributions, community guidelines and private project notes.',
    '.repo-grid [title="Follow in contriDeck"]',
  ],
  [
    'discover',
    'Find your next issue',
    'Open Search filters, choose a label and search. Save an issue to revisit it. Check assignments and discussion before starting.',
    '.cd-repos summary',
  ],
  [
    'analytics',
    'Measure progress',
    'Change the date range, then explore the chart and compare repositories. Export the filtered data from the toolbar. Merge rate uses completed PRs.',
    '.anTools select',
  ],
  [
    'activity',
    'Trace a change',
    'Select an event to open its contribution. This timeline combines openings, imported conversations and outcomes.',
    '.lineItem',
  ],
  [
    'insights',
    'Identify blockers',
    'Open a finding to investigate a review, failed check or conflict. One PR can have several blockers. Use the date and repository filters to narrow the results.',
    '.lineItem',
  ],
  [
    'programs',
    'Prepare for GSoC',
    'Track an organization such as vercel, then expand it to record ideas and proposal notes. Check the timeline for milestones. Tracking does not confirm participation.',
    '[aria-label="Organization name"]',
  ],
  [
    'goals',
    'Make a plan',
    'Add a goal and tick it off. Private contribution notes, reminders and repository notes also appear here.',
    '[aria-label="Goal"]',
  ],
  [
    'portfolio',
    'Build your portfolio',
    'Select contributions and add context, then preview your Markdown. Export creates a file without publishing anything.',
    '.journey .row button',
  ],
  [
    'notifications',
    'Catch up on updates',
    'Use the bell in the top bar to see unread updates and upcoming goals. Switch to All updates for the full list or Archived for dismissed items.',
    '.views',
  ],
  [
    'search',
    'Jump anywhere',
    'Use Search in the top bar or Ctrl / Cmd + K in your workspace. Try typing analytics here, then press Enter. You can also find repositories, contributions and saved views.',
    'input',
  ],
  [
    'health',
    'Check PR health',
    'Inspect the signals for an open PR. Select Feedback to track conversations and mark a thread addressed privately. Follow-ups lets you schedule reminders and log messages you sent yourself.',
    '.healthCenter .views',
  ],
  [
    'settings',
    'Make it yours',
    'Try another appearance. In Settings you can manage shortcuts, workspace goals and your connection. Use Refresh in the top bar to sync GitHub. Replay this tour anytime from Settings.',
    'select',
  ],
] as const

const topics = lessons.map(([key]) => {
  const entry = nav.find(([id]) => id === key)
  if (entry) return { label: entry[1], Icon: entry[2] }
  if (key === 'health') return { label: 'PR health', Icon: GitPullRequest }
  if (key === 'detail') return { label: 'PR details', Icon: GitPullRequest }
  if (key === 'notes') return { label: 'Private notes', Icon: NotebookPen }
  return { label: 'Search', Icon: Search }
})

export function Tour({ close, light }: { close: () => void; light: boolean }) {
  const [index, setIndex] = useState(-1)
  const [items] = useState(() => seed())
  const [prefs, setPrefs] = useState<Prefs>({ theme: light ? 'light' : 'dark' })
  const [query, setQuery] = useState('')
  const [selected, select] = useState<Item>()
  const [tried, mark] = useState(false)
  const panel = useRef<HTMLDialogElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [linked, setLinked] = useState<number>()
  const [lesson, title, description, selector] = lessons[Math.max(index, 0)]
  const page = linked === undefined ? lesson : lessons[linked][0]
  const inTour = index >= 0
  function jump(n: number, search = '') {
    setLinked(undefined)
    if (n >= lessons.length) {
      close()
      return
    }
    setQuery(search)
    select(undefined)
    mark(false)
    setIndex(n)
  }
  function go(url: string) {
    const [key, search = ''] = url.replace(/^\/app\//, '').split('?')
    if (['reviews', 'follow-ups'].includes(key)) {
      setQuery('center=' + key + '&' + search)
      mark(true)
      return
    }
    const n = lessons.findIndex(([id]) => id === key)
    if (n < 0) return
    setLinked(n === index ? undefined : n)
    setQuery(search)
    mark(true)
  }
  const props: Props = {
    login: 'alex',
    demo: true,
    items,
    page,
    prefs,
    go,
    search: query,
    open: select,
    save: (patch) => {
      setPrefs((prev) => ({ ...prev, ...patch }))
      mark(true)
    },
  }
  useLayoutEffect(() => {
    if (!inTour) return
    const d = panel.current!
    d.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = previous
    }
  }, [inTour])
  useLayoutEffect(() => {
    const root = preview.current
    if (!root) return
    root.scrollTop = 0
    heading.current?.focus({ preventScroll: true })
    if (linked !== undefined) return
    const target = root.querySelector<HTMLElement>(selector)
    if (!target) return
    target.classList.add('tryThis')
    const a = target.getBoundingClientRect(),
      b = root.getBoundingClientRect()
    if (a.bottom > b.bottom - 12) root.scrollTop += a.top - b.top - 36
    return () => target.classList.remove('tryThis')
  }, [index, selector, linked])
  useEffect(() => {
    if (index >= 0)
      panel.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest' })
  }, [index])
  if (index < 0)
    return (
      <Modal close={close}>
        <div className="tourIntro stack">
          <span className="tourLabel">
            <Map /> Workspace tour
          </span>
          <h2>Get to know contriDeck</h2>
          <p>
            Try reviewing a pull request, saving a note and finding your next issue. Explore all{' '}
            {lessons.length} steps or jump to what you need.
          </p>
          <div className="practiceHint">
            <MousePointerClick />
            Practice with sample data. Nothing you try here changes your workspace or GitHub.
          </div>
          <div className="row">
            <button className="btn" onClick={close}>
              Skip tour
            </button>
            <span className="spacer" />
            <button className="btn primary" onClick={() => jump(0)}>
              Start tour <ArrowRight />
            </button>
          </div>
          <small>Replay anytime from Settings.</small>
        </div>
      </Modal>
    )
  const dark =
    prefs.theme === 'dark' || (prefs.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  return (
    <dialog
      ref={panel}
      className={'workspace guided ' + (dark ? '' : 'light')}
      aria-label="Interactive workspace tour"
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        close()
      }}
    >
      <header className="row">
        <span className="tourLabel">
          <Map /> Workspace tour
        </span>
        <span className="spacer" />
        <small>Practice data</small>
        <button onClick={close} className="btn">
          Skip tour
        </button>
      </header>
      <nav aria-label="Tour steps">
        {topics.map(({ Icon, label }, n) => (
          <button key={label} aria-current={index === n ? 'step' : undefined} onClick={() => jump(n)}>
            <Icon />
            {label}
          </button>
        ))}
        {prefs.views?.map((v, i) => (
          <button key={i} onClick={() => go(v.url)}>
            {v.name}
          </button>
        ))}
        {prefs.follow?.map((r) => (
          <button key={r} onClick={() => go('repositories?repo=' + r)}>
            {r}
          </button>
        ))}
      </nav>
      <div className="lesson" aria-live="polite">
        <select aria-label="Jump to step" value={index} onChange={(e) => jump(Number(e.target.value))}>
          {topics.map(({ label }, i) => (
            <option key={label} value={i}>
              {i + 1}. {label}
            </option>
          ))}
        </select>
        <h2 ref={heading} tabIndex={-1}>
          {linked === undefined ? title : topics[linked].label}
        </h2>
        {linked === undefined ? (
          <p>{description}</p>
        ) : (
          <button className="btn returnLesson" onClick={() => jump(index)}>
            <ArrowLeft />
            Return to lesson
          </button>
        )}
      </div>
      <div
        className="practice"
        key={index + '-' + page}
        ref={preview}
        onChange={() => mark(true)}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button,summary')) mark(true)
        }}
      >
        {page === 'health' ? (
          <Health key={query} {...props} page={new URLSearchParams(query).get('center') || 'health'} />
        ) : page === 'overview' ? (
          <Overview {...props} />
        ) : page === 'detail' || page === 'notes' ? (
          <Detail
            {...props}
            item={items[0]}
            initialTab={page === 'notes' ? 'Notes' : 'Overview'}
            close={() => jump(1)}
          />
        ) : page === 'repositories' || page === 'discover' ? (
          <Repos {...props} />
        ) : page === 'analytics' || page === 'insights' ? (
          <Analytics {...props} />
        ) : page === 'activity' ? (
          <Timeline {...props} />
        ) : page === 'programs' || page === 'goals' || page === 'portfolio' ? (
          <Journey {...props} />
        ) : page === 'search' ? (
          <PracticeSearch {...props} />
        ) : page === 'settings' ? (
          <div className="settings stack">
            <h3>Appearance</h3>
            <select
              aria-label="Practice theme"
              value={prefs.theme}
              onChange={(e) => props.save({ theme: e.target.value })}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
            <label>
              <input
                type="checkbox"
                checked={prefs.shortcuts !== false}
                onChange={(e) => props.save({ shortcuts: e.target.checked })}
              />{' '}
              Single-key shortcuts
            </label>
            <p>
              Press ? in your workspace for shortcuts. Use J and K to move through rows, Enter to open and Esc
              to close.
            </p>
            <h3>Ready to explore?</h3>
            <p>Finish to return to your workspace. Your practice changes will be discarded.</p>
          </div>
        ) : (
          <Lists {...props} />
        )}
      </div>
      <footer className="row">
        <progress aria-label="Tour progress" value={index + 1} max={lessons.length} />
        <b>
          Step {index + 1} of {lessons.length}
        </b>
        {tried && (
          <span className="green row">
            <CheckCircle2 /> Tried it
          </span>
        )}
        <span className="spacer" />
        <button
          className="btn"
          disabled={!index && linked === undefined}
          onClick={() => jump(linked === undefined ? index - 1 : index)}
        >
          <ArrowLeft />
          Back
        </button>
        <button className="btn primary" onClick={() => jump(index + 1)}>
          {index === lessons.length - 1 ? 'Finish tour' : 'Next'}
          <ArrowRight />
        </button>
      </footer>
      {selected && (
        <Modal wide close={() => select(undefined)}>
          <Detail {...props} item={selected} close={() => select(undefined)} />
        </Modal>
      )}
    </dialog>
  )
}
function PracticeSearch(p: Props) {
  const [value, set] = useState('')
  const links: [string, () => void][] = [
    ...nav.slice(0, 14).map(([id, label]): [string, () => void] => [label, () => p.go(id)]),
    ...(p.prefs.views ?? []).map((v): [string, () => void] => [v.name, () => p.go(v.url)]),
    ...[...new Set(p.items.map((i) => i.repo))].map((r): [string, () => void] => [
      r,
      () => p.go('repositories?repo=' + r),
    ]),
    ...p.items.map((i): [string, () => void] => [i.repo + ' #' + i.number + ' ' + i.title, () => p.open(i)]),
  ]
  const results = links
    .filter(([label]) => label.toLowerCase().includes(value.trim().toLowerCase()))
    .slice(0, 12)
  return (
    <div
      className="stack palette"
      onKeyDown={(e) => {
        if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
        e.preventDefault()
        const list = [...e.currentTarget.querySelectorAll<HTMLElement>('input,button')]
        const i = list.indexOf(document.activeElement as HTMLElement)
        list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus()
      }}
    >
      <input
        aria-label="Practice search"
        placeholder="Search sample contributions and pages"
        value={value}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') results[0]?.[1]()
        }}
      />
      {results.map(([label, run]) => (
        <button key={label} onClick={run}>
          {label}
        </button>
      ))}
      {!results.length && <p>No matches. Try a repository or PR number.</p>}
    </div>
  )
}
