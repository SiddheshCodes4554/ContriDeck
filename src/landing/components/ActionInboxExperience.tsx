import { useState } from 'react'
import { assess } from '../../engine'
import type { Item } from '../../types'

const basePr: Item = {
  id: 'sim-pr',
  repo: 'vercel/next.js',
  number: 4821,
  url: 'https://github.com/vercel/next.js',
  title: 'Fix hydration mismatch when streaming suspense boundaries',
  type: 'pr',
  created: new Date(Date.now() - 5 * 86400_000).toISOString(),
  updated: new Date(Date.now() - 2 * 3600_000).toISOString(),
  state: 'OPEN',
  review: 'REVIEW_REQUIRED',
  ci: 'PASSING',
  merge: 'MERGEABLE',
  threads: 0,
}

export default function ActionInboxExperience() {
  const [ci, setCi] = useState<'PASSING' | 'FAILING' | 'PENDING'>('PASSING')
  const [review, setReview] = useState<'REVIEW_REQUIRED' | 'CHANGES_REQUESTED' | 'APPROVED'>(
    'CHANGES_REQUESTED',
  )
  const [merge, setMerge] = useState<'MERGEABLE' | 'CONFLICTING'>('MERGEABLE')
  const [threads, setThreads] = useState<number>(1)

  const simulated: Item = { ...basePr, ci, review, merge, threads }
  const result = assess(simulated)

  return (
    <section className="cd-chapter-band dark-band" id="inbox" aria-labelledby="inbox-title" data-reveal>
      <div className="cd-section-wrap">
        <div className="cd-two-col">
          <div className="cd-chapter-copy">
            <span className="cd-chapter-label">CHAPTER 01 & 02 · THE PROBLEM & THE ACTION INBOX</span>
            <h2 id="inbox-title" className="cd-section-h2">
              A failed check needs your attention. A pull request waiting for review can wait.
            </h2>
            <p className="cd-chapter-p">
              You check one pull request. Another needs a fix. Someone replied yesterday. A third is
              waiting on CI. GitHub treats every notification with the same urgency.
            </p>
            <p className="cd-chapter-p">
              contriDeck inspects the actual state of each contribution—review decisions, check runs,
              mergeability, unresolved threads, and assignments—and separates work that needs you
              from work waiting on someone else.
            </p>
          </div>

          <div className="cd-inbox-lab" role="region" aria-label="Interactive priority calculator">
            <div className="lab-head">
              <span className="cd-mono">LIVE PRIORITY CLASSIFIER · ENGINE.TS</span>
              <span className={`cd-status-badge ${result.owner === 'USER' ? 'action' : 'waiting'}`}>
                {result.priority} · Score {result.score}
              </span>
            </div>

            <div className="lab-controls">
              <div className="lab-row">
                <span>CI Checks</span>
                <div className="lab-seg">
                  {(['PASSING', 'FAILING', 'PENDING'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={ci === v ? 'active' : ''}
                      onClick={() => setCi(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lab-row">
                <span>Review</span>
                <div className="lab-seg">
                  {(['CHANGES_REQUESTED', 'REVIEW_REQUIRED', 'APPROVED'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={review === v ? 'active' : ''}
                      onClick={() => setReview(v)}
                    >
                      {v.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lab-row">
                <span>Merge state</span>
                <div className="lab-seg">
                  {(['MERGEABLE', 'CONFLICTING'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={merge === v ? 'active' : ''}
                      onClick={() => setMerge(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lab-row">
                <span>Unresolved threads</span>
                <div className="lab-seg">
                  {[0, 1, 3].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={threads === v ? 'active' : ''}
                      onClick={() => setThreads(v)}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lab-output">
              <div>
                <span className="cd-mono">OWNER</span>
                <strong>{result.owner}</strong>
              </div>
              <div>
                <span className="cd-mono">INBOX REASON</span>
                <strong>{result.reason}</strong>
              </div>
              <div className="full">
                <span className="cd-mono">WHY IT APPEARS HERE</span>
                <p>{result.next}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
