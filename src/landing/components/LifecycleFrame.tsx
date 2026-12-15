import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { anchorItem } from '../data/storyData'

const stops = [
  {
    id: 'review-requested',
    label: 'Review requested',
    github: 'Pull request opened against main; CI passed and reviewer @sam was requested.',
    contrideck: 'Listed as Awaiting review (Low priority, owner: MAINTAINER). Stays out of your action queue.',
    action: 'No action needed from you yet.',
  },
  {
    id: 'changes-requested',
    label: 'Changes requested',
    github: '@sam requested a regression test covering segment invalidation during navigation.',
    contrideck: 'Promoted to Critical priority (owner: USER) with the reviewer comment attached.',
    action: 'Action required: read the excerpt, write the test, and push.',
  },
  {
    id: 'updated',
    label: 'Updated',
    github: 'You pushed new commits with the regression test; CI checks are passing.',
    contrideck: 'Timestamp updates and review state resets to awaiting re-review.',
    action: 'Wait for maintainer re-review.',
  },
  {
    id: 'merged',
    label: 'Merged',
    github: '@sam approved and merged #72841 into the default branch.',
    contrideck: 'Leaves the active inbox and enters your repository history and merge-time analytics.',
    action: 'Complete — no further action.',
  },
] as const

export default function LifecycleFrame() {
  const [step, setStep] = useState(1)
  const current = stops[step]
  const pathWidth = 760
  const nodeXs = [60, 273, 486, 700]
  const activeX = nodeXs[step]

  return (
    <section className="ed-lifecycle" id="lifecycle" aria-labelledby="ed-lc-title">
      <div className="ed-wrap">
        <div className="ed-lc-head">
          <div>
            <span className="ed-mono ed-kicker">
              ILLUSTRATIVE PROGRESSION · {anchorItem.repo} #{anchorItem.number}
            </span>
            <h2 id="ed-lc-title" className="ed-h2">
              Follow one pull request to the merge.
            </h2>
          </div>

          <div className="ed-lc-steppers">
            <button
              type="button"
              aria-label="Previous lifecycle stop"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ChevronLeft /> Prev
            </button>
            <span className="ed-mono">
              {step + 1} / {stops.length}
            </span>
            <button
              type="button"
              aria-label="Next lifecycle stop"
              disabled={step === stops.length - 1}
              onClick={() => setStep((s) => Math.min(stops.length - 1, s + 1))}
            >
              Next <ChevronRight />
            </button>
          </div>
        </div>

        {/* Desktop horizontal SVG branch schematic */}
        <div className="ed-lc-schematic" aria-hidden="true">
          <svg viewBox={`0 0 ${pathWidth} 44`} fill="none">
            <line x1={nodeXs[0]} y1="22" x2={nodeXs[3]} y2="22" stroke="#CCC7BA" strokeWidth="2" />
            <line
              className="ed-lc-active-line"
              x1={nodeXs[0]}
              y1="22"
              x2={activeX}
              y2="22"
              stroke="#C63520"
              strokeWidth="3"
            />
            {nodeXs.map((x, idx) => (
              <circle
                key={x}
                cx={x}
                cy="22"
                r={idx === step ? 7 : 5}
                fill={idx === step ? '#C63520' : idx < step ? '#181816' : '#F3F0E7'}
                stroke={idx <= step ? '#C63520' : '#605E55'}
                strokeWidth="2"
              />
            ))}
          </svg>
        </div>

        <div className="ed-lc-stops" role="tablist" aria-label="Pull request lifecycle stops">
          {stops.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={step === idx}
              className={`ed-lc-stop ${step === idx ? 'active' : ''} ${idx < step ? 'passed' : ''}`}
              onClick={() => setStep(idx)}
            >
              <span className="ed-mono">0{idx + 1}</span>
              <strong>{s.label}</strong>
            </button>
          ))}
        </div>

        <dl className="ed-lc-readout">
          <div>
            <dt className="ed-mono">WHAT CHANGED ON GITHUB</dt>
            <dd>{current.github}</dd>
          </div>
          <div>
            <dt className="ed-mono">WHAT CONTRIDECK SHOWS</dt>
            <dd>{current.contrideck}</dd>
          </div>
          <div>
            <dt className="ed-mono">CONTRIBUTOR ACTION</dt>
            <dd className={step === 1 ? 'ed-lc-action-hot' : ''}>{current.action}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
