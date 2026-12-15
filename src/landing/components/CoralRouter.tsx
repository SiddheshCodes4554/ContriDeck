import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  CheckCircle2,
  CircleDot,
  CircleX,
  GitMerge,
  GitPullRequest,
  MessageSquareText,
  RotateCcw,
  SlidersHorizontal,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import { assess, ago } from '../../engine'
import type { Item } from '../../types'
import { getInitialStoryItems } from '../data/storyData'
import { useReducedMotion } from '../motion/useMotion'

type SortMode = 'repo' | 'attention'

export default function CoralRouter() {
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
        ? 'Sorted by needs my attention using workspace priority rules.'
        : 'Sorted by repository source.',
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
      el.animate([{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }], {
        duration: 480,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      })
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
            events: [{ at: it.updated, actor: 'you', text: 'Sample: Fixed failing check; CI green.', url: '' }],
          }
        }
        if (it.review === 'CHANGES_REQUESTED') {
          return {
            ...it,
            review: 'APPROVED',
            events: [{ at: it.updated, actor: 'sam', text: 'Sample: Regression test added and approved.', url: '' }],
          }
        }
        if (it.merge === 'CONFLICTING') {
          return {
            ...it,
            merge: 'MERGEABLE',
            events: [{ at: it.updated, actor: 'you', text: 'Sample: Rebased branch; conflicts cleared.', url: '' }],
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
    setAnnouncement(`Simulated resolving ${target.repo} #${target.number} in sample only.`)
  }

  const simulateIncomingCi = () => {
    capturePositions()
    setItems((prev) =>
      prev.map((it) =>
        it.id === 'demo5'
          ? {
              ...it,
              ci: 'FAILING',
              events: [{ at: it.updated, actor: 'ci', text: 'Sample event: Docs link check failed.', url: '' }],
            }
          : it,
      ),
    )
    setSelectedId('demo5')
    setAnnouncement('Simulated failing CI check on supabase/supabase #31967.')
  }

  const resetSample = () => {
    capturePositions()
    setItems(getInitialStoryItems())
    setMode('repo')
    setSelectedId('demo0')
    setAnnouncement('Sample contributions reset.')
  }

  return (
    <section className="mk-coral-section" id="router" aria-labelledby="mk-router-title" data-reveal>
      <div className="mk-wrap">
        <div className="mk-center-head">
          <span className="mk-eyebrow-tag">
            <SlidersHorizontal /> CONTRIBUTION ROUTER · SAMPLE ACTIVITY
          </span>
          <h2 id="mk-router-title" className="mk-h2">
            Untangle six repositories in one click.
          </h2>
          <p className="mk-sub">
            Toggle between raw repository order and <strong>Needs my attention</strong> to watch the
            same pull requests and issues reorganize using contriDeck’s real priority engine.
          </p>

          <div className="mk-router-top-actions">
            <div className="mk-segmented" role="radiogroup" aria-label="Contribution sort mode">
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
            <button type="button" className="mk-btn-ghost" onClick={simulateIncomingCi}>
              <Zap /> Simulate CI event
            </button>
            <button type="button" className="mk-btn-ghost" onClick={resetSample}>
              <RotateCcw /> Reset sample
            </button>
          </div>
        </div>

        <div className="sr-only" aria-live="polite">
          {announcement}
        </div>

        {/* CORAL-FRAMED SPLIT SHOWCASE (Inspired by Reference 1) */}
        <div className="mk-coral-frame">
          {/* Left Dark Evidence & Control Panel */}
          <aside className="mk-coral-dark" aria-label="Selected contribution inspector">
            <div className="mk-dark-meta">
              <span className="mk-mono">
                {activeEntry.item.repo} #{activeEntry.item.number}
              </span>
              <span className="mk-dark-pill">
                {activeEntry.assessment.priority} · {activeEntry.assessment.owner}
              </span>
            </div>

            <h3>{activeEntry.item.title}</h3>

            <div className="mk-dark-box">
              <span className="mk-mono">REPOSITORY EVIDENCE</span>
              <p>
                {activeEntry.item.events?.[0]?.text.replace(/^CHANGES_REQUESTED - /, '') ||
                  'No recent events.'}
              </p>
              <div className="mk-dark-kv mk-mono">
                <span>CI: {activeEntry.item.ci || 'PASSING'}</span>
                <span>Review: {activeEntry.item.review || 'OPEN'}</span>
                <span>Merge: {activeEntry.item.merge || 'MERGEABLE'}</span>
              </div>
            </div>

            <div className="mk-dark-box">
              <span className="mk-mono">SUGGESTED NEXT STEP</span>
              <p>{activeEntry.assessment.next}</p>
            </div>

            <div className="mk-dark-foot">
              {activeEntry.item.state !== 'MERGED' && (
                <button type="button" className="mk-btn-coral" onClick={simulateResolve}>
                  <CheckCircle2 /> Simulate resolving
                </button>
              )}
              <a href={`/demo/overview?item=${activeEntry.item.id}`} className="mk-dark-link">
                Open in demo <ArrowUpRight />
              </a>
            </div>
          </aside>

          {/* Right Crisp White FLIP-Animated Flow Panel */}
          <div className="mk-coral-white">
            <div className="mk-flow-header">
              <span className="mk-mono">
                {mode === 'attention'
                  ? 'PRIORITIZED ACTION QUEUE'
                  : 'INCOMING REPOSITORY STREAM'}
              </span>
              <span className="mk-mono">
                {ordered.filter((o) => o.assessment.owner === 'USER').length} needing you
              </span>
            </div>

            <div className="mk-flow-list" role="listbox" aria-label="Sample contributions">
              {ordered.map(({ item, assessment }) => {
                const selected = item.id === activeEntry.item.id
                const needsUser = assessment.owner === 'USER'
                const isMerged = item.state === 'MERGED'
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
                    className={`mk-flow-node ${selected ? 'selected' : ''} ${
                      mode === 'attention' && !needsUser ? 'quiet' : ''
                    }`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span className="mk-node-connector" aria-hidden="true" />
                    <span className="mk-node-icon">
                      {isMerged ? (
                        <GitMerge className="c-plum" />
                      ) : item.ci === 'FAILING' ? (
                        <CircleX className="c-coral" />
                      ) : item.review === 'CHANGES_REQUESTED' ? (
                        <MessageSquareText className="c-coral" />
                      ) : item.merge === 'CONFLICTING' ? (
                        <TriangleAlert className="c-amber" />
                      ) : item.type === 'issue' ? (
                        <CircleDot className="c-emerald" />
                      ) : (
                        <GitPullRequest className="c-muted" />
                      )}
                    </span>

                    <div className="mk-node-content">
                      <div className="mk-node-meta mk-mono">
                        <span>{item.repo}</span>
                        <span>#{item.number}</span>
                        <span>{ago(item.updated)}</span>
                      </div>
                      <strong>{item.title}</strong>
                    </div>

                    <span
                      className={`mk-node-badge ${
                        isMerged ? 'plum' : needsUser ? 'coral' : 'neutral'
                      }`}
                    >
                      {assessment.reason}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
