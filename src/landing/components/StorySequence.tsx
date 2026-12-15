import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { assess, ago } from '../../engine'
import type { Item } from '../../types'
import { getInitialStoryItems } from '../data/storyData'
import { useReducedMotion } from '../motion/useMotion'

type SortMode = 'repo' | 'attention'

export default function StorySequence() {
  const reduced = useReducedMotion()
  const [items, setItems] = useState<Item[]>(() => getInitialStoryItems())
  const [mode, setMode] = useState<SortMode>('repo')
  const [selectedId, setSelectedId] = useState<string>('demo0')
  const [announcement, setAnnouncement] = useState('')

  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const prevTops = useRef<Map<string, number>>(new Map())

  const assessed = useMemo(
    () =>
      items.map((item) => ({
        item,
        assessment: assess(item),
      })),
    [items],
  )

  const ordered = useMemo(() => {
    if (mode === 'repo') return assessed
    return [...assessed].sort((a, b) => {
      const aDone = a.item.state === 'MERGED' ? 1 : 0
      const bDone = b.item.state === 'MERGED' ? 1 : 0
      if (aDone !== bDone) return aDone - bDone
      return b.assessment.score - a.assessment.score
    })
  }, [assessed, mode])

  const capturePositions = () => {
    const map = new Map<string, number>()
    rowRefs.current.forEach((el, id) => {
      map.set(id, el.getBoundingClientRect().top)
    })
    prevTops.current = map
  }

  const switchMode = (next: SortMode) => {
    if (next === mode) return
    capturePositions()
    setMode(next)
    setAnnouncement(
      next === 'attention'
        ? 'Sorted by needs my attention. Actionable pull requests moved to the top.'
        : 'Sorted by repository.',
    )
  }

  useLayoutEffect(() => {
    if (reduced || prevTops.current.size === 0) return
    rowRefs.current.forEach((el, id) => {
      const oldTop = prevTops.current.get(id)
      if (oldTop === undefined) return
      const newTop = el.getBoundingClientRect().top
      const delta = oldTop - newTop
      if (Math.abs(delta) < 1) return
      el.animate(
        [
          { transform: `translateY(${delta}px)` },
          { transform: 'translateY(0)' },
        ],
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        },
      )
    })
    prevTops.current.clear()
  }, [ordered, reduced])

  const activeEntry = assessed.find((e) => e.item.id === selectedId) || ordered[0]

  const simulateResolve = () => {
    const target = activeEntry.item
    capturePositions()
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== target.id) return it
        if (it.ci === 'FAILING') {
          return {
            ...it,
            ci: 'PASSING',
            events: [{ at: it.updated, actor: 'you', text: 'Sample: Fixed failing suite; CI passing.', url: '' }],
          }
        }
        if (it.review === 'CHANGES_REQUESTED') {
          return {
            ...it,
            review: 'APPROVED',
            events: [{ at: it.updated, actor: 'sam', text: 'Sample: Regression test added and approved.', url: '' }],
          }
        }
        return {
          ...it,
          state: 'MERGED',
          review: 'APPROVED',
          mergedAt: it.updated,
          events: [{ at: it.updated, actor: 'maintainer', text: 'Sample: Merged into main.', url: '' }],
        }
      }),
    )
    setAnnouncement(`Simulated resolution for ${target.repo} #${target.number} in sample only.`)
  }

  const resetSample = () => {
    capturePositions()
    setItems(getInitialStoryItems())
    setMode('repo')
    setSelectedId('demo0')
    setAnnouncement('Sample activity reset.')
  }

  const getRoleLabel = (item: Item, owner: string) => {
    if (item.state === 'MERGED') return 'Merged'
    if (owner === 'USER') return item.ci === 'FAILING' ? 'CI failing' : 'Changes requested'
    return 'Waiting on maintainer'
  }

  return (
    <>
      {/* Second Frame: Widening */}
      <section className="ed-widen" id="widening" aria-labelledby="ed-widen-title">
        <div className="ed-wrap">
          <div className="ed-widen-head">
            <span className="ed-mono ed-kicker">SAMPLE ACTIVITY · FOUR REPOSITORIES</span>
            <h2 id="ed-widen-title" className="ed-h2">
              One pull request is easy to remember. Four repositories are not.
            </h2>
            <p className="ed-sub">
              The same contribution from <span className="ed-mono">vercel/next.js #72841</span> now sits
              alongside a failing CI check, a PR waiting on a maintainer, and work that already merged.
            </p>
          </div>

          <div className="ed-scatter-grid">
            {items.map((item) => {
              const st = assess(item)
              const isAnchor = item.id === 'demo0'
              const evidence = item.events?.[0]?.text.replace(/^CHANGES_REQUESTED - /, '') || ''
              return (
                <article
                  key={item.id}
                  className={`ed-scatter-row ${isAnchor ? 'is-anchor' : ''}`}
                >
                  <div className="ed-scatter-source">
                    <span className="ed-mono">{item.repo}</span>
                    <span className="ed-mono">#{item.number} · {ago(item.updated)}</span>
                  </div>
                  <svg className="ed-scatter-line" viewBox="0 0 80 20" fill="none" aria-hidden="true">
                    <line
                      x1="0"
                      y1="10"
                      x2="80"
                      y2="10"
                      stroke={isAnchor ? '#C63520' : '#CCC7BA'}
                      strokeWidth={isAnchor ? 2 : 1.25}
                    />
                    <circle cx="76" cy="10" r="3" fill={isAnchor ? '#C63520' : '#605E55'} />
                  </svg>
                  <div className="ed-scatter-body">
                    <div className="ed-scatter-top">
                      <strong>{item.title}</strong>
                      <span className={`ed-tag ${item.state === 'MERGED' ? 'merged' : st.owner === 'USER' ? 'vermilion' : 'muted'}`}>
                        {getRoleLabel(item, st.owner)}
                      </span>
                    </div>
                    <p>{evidence}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* Third Frame: Signature Interaction (Dark Ink Band + FLIP Sorting) */}
      <section className="ed-story-band" id="story" aria-labelledby="ed-story-title">
        <div className="ed-wrap">
          <div className="ed-story-header">
            <div>
              <span className="ed-mono ed-kicker-ink">INTERACTIVE INBOX · SAMPLE ACTIVITY</span>
              <h2 id="ed-story-title" className="ed-h2-ink">
                Which of these things do I need to deal with today?
              </h2>
            </div>

            <div className="ed-sort-controls">
              <div className="ed-mode-switch" role="radiogroup" aria-label="Sort contributions">
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'repo'}
                  className={mode === 'repo' ? 'active' : ''}
                  onClick={() => switchMode('repo')}
                >
                  By repository
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'attention'}
                  className={mode === 'attention' ? 'active' : ''}
                  onClick={() => switchMode('attention')}
                >
                  Needs my attention
                </button>
              </div>
              <button type="button" className="ed-reset-btn" onClick={resetSample}>
                <RotateCcw /> Reset sample
              </button>
            </div>
          </div>

          <div className="sr-only" aria-live="polite">
            {announcement}
          </div>

          <div className="ed-sorter-layout">
            <div className="ed-sorter-list" role="listbox" aria-label="Sample contributions">
              {ordered.map(({ item, assessment }) => {
                const selected = item.id === activeEntry.item.id
                const needsUser = assessment.owner === 'USER'
                const isMerged = item.state === 'MERGED'
                const roleLabel = getRoleLabel(item, assessment.owner)

                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      if (el) rowRefs.current.set(item.id, el)
                      else rowRefs.current.delete(item.id)
                    }}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={`ed-sort-row ${selected ? 'selected' : ''} ${
                      mode === 'attention' && !needsUser ? 'lowered' : ''
                    }`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <div className="ed-sort-source">
                      <span className="ed-mono">{item.repo}</span>
                      <span className="ed-mono">#{item.number}</span>
                    </div>

                    <div className="ed-sort-main">
                      <strong>{item.title}</strong>
                      <span className="ed-mono ed-sort-age">
                        {mode === 'attention' ? `${assessment.priority} priority` : `updated ${ago(item.updated)}`}
                      </span>
                    </div>

                    <span
                      className={`ed-ink-badge ${
                        isMerged ? 'merged' : needsUser ? 'amber' : 'muted'
                      }`}
                    >
                      {roleLabel}
                    </span>
                  </button>
                )
              })}
            </div>

            <aside className="ed-evidence-pane" aria-label="Selected contribution evidence">
              <div className="ed-ev-head">
                <span className="ed-mono">
                  {activeEntry.item.repo} #{activeEntry.item.number}
                </span>
                <span className="ed-mono ed-ev-owner">
                  OWNER: {activeEntry.assessment.owner}
                </span>
              </div>

              <h3 className="ed-ev-title">{activeEntry.item.title}</h3>

              <div className="ed-ev-block">
                <span className="ed-mono">REPOSITORY EVIDENCE</span>
                <p>
                  {activeEntry.item.events?.[0]?.text.replace(/^CHANGES_REQUESTED - /, '') ||
                    'No recent events.'}
                </p>
                <div className="ed-ev-meta ed-mono">
                  <span>CI: {activeEntry.item.ci || 'PASSING'}</span>
                  <span>Review: {activeEntry.item.review || 'OPEN'}</span>
                  <span>Merge: {activeEntry.item.merge || 'MERGEABLE'}</span>
                </div>
              </div>

              <div className="ed-ev-block">
                <span className="ed-mono">SUGGESTED NEXT STEP</span>
                <p>{activeEntry.assessment.next}</p>
              </div>

              <div className="ed-ev-actions">
                {activeEntry.item.state !== 'MERGED' && (
                  <button type="button" className="ed-btn-amber" onClick={simulateResolve}>
                    Simulate resolving in sample
                  </button>
                )}
                <a
                  href={`/demo/overview?item=${activeEntry.item.id}`}
                  className="ed-ev-demo-link"
                >
                  Open in demo <ArrowUpRight />
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
